const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { initializeDatabase } = require('./db/init');
const { query, run, get } = require('./db');
const acquisitionService = require('./acquisition/acquisitionService');
const translationService = require('./services/translationService');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Ensure directories exist
const uploadDir = path.resolve(__dirname, 'storage/newspapers');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
const samplesDir = path.resolve(__dirname, 'samples');
if (!fs.existsSync(samplesDir)) {
  fs.mkdirSync(samplesDir, { recursive: true });
}

// Multer storage configuration for custom uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});
const upload = multer({ storage });

// Serve static storage and samples
app.use('/storage/newspapers', express.static(uploadDir));
app.use('/samples', express.static(samplesDir));

// --- API ENDPOINTS ---

// 1. Dashboard Stats
app.use('/api/dashboard/stats', async (req, res) => {
  try {
    const clientsCount = await get('SELECT count(*) as count FROM clients');
    const propertiesCount = await get('SELECT count(*) as count FROM monitored_properties');
    const pagesCount = await get('SELECT count(*) as count FROM newspaper_pages');
    const disputesCount = await get('SELECT count(*) as count FROM dispute_notices WHERE is_dispute = 1');
    const notificationCount = await get('SELECT count(*) as count FROM notifications WHERE is_read = 0');
    
    const riskCounts = await query(`
      SELECT risk_level, count(*) as count 
      FROM dispute_notices 
      WHERE is_dispute = 1 
      GROUP BY risk_level
    `);
    
    const recentActivity = await query(`
      SELECT action, details, timestamp 
      FROM audit_logs 
      ORDER BY timestamp DESC 
      LIMIT 6
    `);

    const riskLevels = { HIGH: 0, MEDIUM: 0, LOW: 0 };
    riskCounts.forEach(r => {
      if (r.risk_level in riskLevels) {
        riskLevels[r.risk_level] = r.count;
      }
    });

    res.json({
      totalClients: clientsCount.count,
      totalProperties: propertiesCount.count,
      totalScannedPages: pagesCount.count,
      totalDisputesDetected: disputesCount.count,
      unreadNotifications: notificationCount.count,
      riskDistribution: riskLevels,
      recentActivity
    });
  } catch (error) {
    console.error('Stats fetch failed:', error);
    res.status(500).json({ error: error.message });
  }
});

// 2. Clients Info & Upgrade Profile (Simulated Auth - defaults to Acme Real Estate ID = 1)
app.get('/api/clients/profile', async (req, res) => {
  try {
    const clientId = req.query.clientId || 1;
    const client = await get('SELECT * FROM clients WHERE id = ?', [clientId]);
    if (!client) return res.status(404).json({ error: 'Client not found' });
    res.json(client);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/clients/upgrade', async (req, res) => {
  try {
    const { clientId, tier } = req.body;
    if (!tier || !['BASIC', 'PROFESSIONAL', 'ENTERPRISE'].includes(tier)) {
      return res.status(400).json({ error: 'Invalid tier specified' });
    }
    const cId = clientId || 1;
    await run('UPDATE clients SET subscription_tier = ? WHERE id = ?', [tier, cId]);
    
    await run(`
      INSERT INTO audit_logs (action, details, timestamp)
      VALUES (?, ?, ?)
    `, ['CLIENT_UPGRADE', `Client ${cId} upgraded to ${tier}`, new Date().toISOString()]);

    res.json({ success: true, tier });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/clients', async (req, res) => {
  try {
    const clients = await query('SELECT * FROM clients');
    res.json(clients);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Monitored Properties
app.get('/api/properties', async (req, res) => {
  try {
    const clientId = req.query.clientId || 1;
    const properties = await query(`
      SELECT p.*, c.name as client_name 
      FROM monitored_properties p
      JOIN clients c ON p.client_id = c.id
      WHERE p.client_id = ?
    `, [clientId]);
    res.json(properties);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/properties', async (req, res) => {
  try {
    const { client_id, survey_number, property_number, village, taluk, district, state, location_coords, identifiers } = req.body;
    
    if (!survey_number || !village || !taluk || !district || !state) {
      return res.status(400).json({ error: 'Survey number, village, taluk, district, and state are required.' });
    }

    const cId = client_id || 1;

    // Check subscription limits before adding properties
    const client = await get('SELECT subscription_tier FROM clients WHERE id = ?', [cId]);
    const currentProps = await get('SELECT count(*) as count FROM monitored_properties WHERE client_id = ?', [cId]);
    
    let limit = 2; // Basic limit
    if (client.subscription_tier === 'PROFESSIONAL') limit = 10;
    if (client.subscription_tier === 'ENTERPRISE') limit = 100;

    if (currentProps.count >= limit) {
      return res.status(403).json({
        error: `Subscription limit reached. Your tier (${client.subscription_tier}) limits you to ${limit} properties.`
      });
    }

    const result = await run(`
      INSERT INTO monitored_properties (client_id, survey_number, property_number, village, taluk, district, state, location_coords, identifiers)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [cId, survey_number, property_number || '', village, taluk, district, state, location_coords || '', identifiers || '']);

    await run(`
      INSERT INTO audit_logs (action, details, timestamp)
      VALUES (?, ?, ?)
    `, ['PROPERTY_ADDED', `Property Survey ${survey_number} added for client ${cId}`, new Date().toISOString()]);

    res.json({ success: true, id: result.id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/properties/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const prop = await get('SELECT survey_number, client_id FROM monitored_properties WHERE id = ?', [id]);
    if (!prop) return res.status(404).json({ error: 'Property not found' });

    await run('DELETE FROM monitored_properties WHERE id = ?', [id]);

    await run(`
      INSERT INTO audit_logs (action, details, timestamp)
      VALUES (?, ?, ?)
    `, ['PROPERTY_DELETED', `Property Survey ${prop.survey_number} deleted for client ${prop.client_id}`, new Date().toISOString()]);

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 4. Dispute Notices
app.get('/api/disputes', async (req, res) => {
  try {
    const disputes = await query(`
      SELECT dn.*, np.page_number, np.image_path, ne.publication_name, ne.publish_date
      FROM dispute_notices dn
      JOIN newspaper_pages np ON dn.page_id = np.id
      JOIN newspaper_editions ne ON np.edition_id = ne.id
      ORDER BY dn.id DESC
    `);
    res.json(disputes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/disputes/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const dispute = await get(`
      SELECT dn.*, np.page_number, np.image_path, ne.publication_name, ne.publish_date, ne.edition_name, ne.language, ne.source
      FROM dispute_notices dn
      JOIN newspaper_pages np ON dn.page_id = np.id
      JOIN newspaper_editions ne ON np.edition_id = ne.id
      WHERE dn.id = ?
    `, [id]);

    if (!dispute) return res.status(404).json({ error: 'Dispute notice not found' });

    const entities = await query('SELECT * FROM extracted_entities WHERE dispute_notice_id = ?', [id]);
    const matches = await query(`
      SELECT pm.*, mp.survey_number, mp.village, mp.taluk, mp.district, mp.client_id, c.name as client_name
      FROM property_matches pm
      JOIN monitored_properties mp ON pm.property_id = mp.id
      JOIN clients c ON mp.client_id = c.id
      WHERE pm.dispute_notice_id = ?
    `, [id]);

    res.json({
      dispute,
      entities,
      matches
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 5. Notifications / Alerts
app.get('/api/notifications', async (req, res) => {
  try {
    const clientId = req.query.clientId || 1;
    const notifications = await query(`
      SELECT n.*, pm.dispute_notice_id
      FROM notifications n
      JOIN property_matches pm ON n.property_match_id = pm.id
      WHERE n.client_id = ?
      ORDER BY n.id DESC
    `, [clientId]);
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/notifications/:id/read', async (req, res) => {
  try {
    const { id } = req.params;
    await run('UPDATE notifications SET is_read = 1 WHERE id = ?', [id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 6. Newspaper Page Ingestion
app.post('/api/newspaper/ingest', upload.single('file'), async (req, res) => {
  try {
    const { 
      publicationName, 
      editionName, 
      publishDate, 
      pageNumber, 
      language, 
      source,
      sampleName
    } = req.body;

    let imagePath = '';

    if (req.file) {
      // Custom file uploaded
      imagePath = `/storage/newspapers/${req.file.filename}`;
    } else if (sampleName) {
      // Using pre-seeded sample file
      imagePath = `/samples/${sampleName}`;
      // Verify sample file actually exists in backend/samples
      const localSamplePath = path.resolve(__dirname, 'samples', sampleName);
      if (!fs.existsSync(localSamplePath)) {
        // Create an empty file placeholder if it doesn't exist
        fs.writeFileSync(localSamplePath, '');
      }
    } else {
      return res.status(400).json({ error: 'Please upload a newspaper image file or select a sample.' });
    }

    const editionData = {
      publicationName: publicationName || 'Regional Chronicle',
      editionName: editionName || 'City Edition',
      publishDate: publishDate || new Date().toISOString().split('T')[0],
      language: language || 'English',
      source: source || (req.file ? 'Upload Portal' : 'Sample Dataset')
    };

    const parsedPageNum = parseInt(pageNumber, 10) || 1;

    console.log(`[Server] Starting ingestion pipeline for ${imagePath}`);
    const result = await acquisitionService.ingestNewspaperPage(
      editionData,
      parsedPageNum,
      imagePath
    );

    res.json(result);
    } catch (error) {
      console.error('Ingestion failed:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // 7. Text Translation
  app.post('/api/translate', async (req, res) => {
    try {
      const { text, targetLanguage, imagePath } = req.body;
      if (!text || !targetLanguage) {
        return res.status(400).json({ error: 'Text and target language are required.' });
      }
      const translatedText = await translationService.translate(text, targetLanguage, imagePath);
      res.json({ translatedText });
    } catch (error) {
      console.error('Translation failed:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Initialize database and start Express
initializeDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`================================================================`);
      console.log(`🚀 Land Dispute Monitoring Server listening on port ${PORT}`);
      console.log(`📁 Ingest storage path: ${uploadDir}`);
      console.log(`================================================================`);
    });
  })
  .catch(err => {
    console.error('Failed to initialize database. Server cannot start.', err);
    process.exit(1);
  });
