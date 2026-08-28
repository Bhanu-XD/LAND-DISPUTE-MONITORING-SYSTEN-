const { run, query } = require('./index');

async function initializeDatabase() {
  console.log('Initializing database tables...');

  // 1. Clients
  await run(`
    CREATE TABLE IF NOT EXISTS clients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subscription_tier TEXT CHECK(subscription_tier IN ('BASIC', 'PROFESSIONAL', 'ENTERPRISE')) DEFAULT 'BASIC'
    )
  `);

  // 2. Monitored Properties
  await run(`
    CREATE TABLE IF NOT EXISTS monitored_properties (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id INTEGER NOT NULL,
      survey_number TEXT NOT NULL,
      property_number TEXT,
      village TEXT NOT NULL,
      taluk TEXT NOT NULL,
      district TEXT NOT NULL,
      state TEXT NOT NULL,
      location_coords TEXT,
      identifiers TEXT,
      FOREIGN KEY(client_id) REFERENCES clients(id) ON DELETE CASCADE
    )
  `);

  // 3. Newspaper Editions
  await run(`
    CREATE TABLE IF NOT EXISTS newspaper_editions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      publication_name TEXT NOT NULL,
      edition_name TEXT NOT NULL,
      publish_date TEXT NOT NULL,
      language TEXT NOT NULL,
      source TEXT NOT NULL,
      ingested_at TEXT NOT NULL
    )
  `);

  // 4. Newspaper Pages
  await run(`
    CREATE TABLE IF NOT EXISTS newspaper_pages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      edition_id INTEGER NOT NULL,
      page_number INTEGER NOT NULL,
      image_path TEXT NOT NULL,
      FOREIGN KEY(edition_id) REFERENCES newspaper_editions(id) ON DELETE CASCADE
    )
  `);

  // 5. Dispute Notices
  await run(`
    CREATE TABLE IF NOT EXISTS dispute_notices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      page_id INTEGER NOT NULL,
      raw_ocr_text TEXT NOT NULL,
      is_dispute INTEGER NOT NULL CHECK(is_dispute IN (0, 1)),
      summary TEXT,
      confidence REAL,
      risk_level TEXT CHECK(risk_level IN ('HIGH', 'MEDIUM', 'LOW')),
      risk_score REAL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(page_id) REFERENCES newspaper_pages(id) ON DELETE CASCADE
    )
  `);

  // 6. Extracted Entities
  await run(`
    CREATE TABLE IF NOT EXISTS extracted_entities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      dispute_notice_id INTEGER NOT NULL,
      entity_type TEXT NOT NULL,
      entity_value TEXT NOT NULL,
      FOREIGN KEY(dispute_notice_id) REFERENCES dispute_notices(id) ON DELETE CASCADE
    )
  `);

  // 7. Property Matches
  await run(`
    CREATE TABLE IF NOT EXISTS property_matches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      dispute_notice_id INTEGER NOT NULL,
      property_id INTEGER NOT NULL,
      match_type TEXT NOT NULL,
      match_confidence REAL NOT NULL,
      FOREIGN KEY(dispute_notice_id) REFERENCES dispute_notices(id) ON DELETE CASCADE,
      FOREIGN KEY(property_id) REFERENCES monitored_properties(id) ON DELETE CASCADE
    )
  `);

  // 8. Notifications
  await run(`
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id INTEGER NOT NULL,
      property_match_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read INTEGER DEFAULT 0 CHECK(is_read IN (0, 1)),
      created_at TEXT NOT NULL,
      FOREIGN KEY(client_id) REFERENCES clients(id) ON DELETE CASCADE,
      FOREIGN KEY(property_match_id) REFERENCES property_matches(id) ON DELETE CASCADE
    )
  `);

  // 9. Audit Logs
  await run(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      details TEXT,
      timestamp TEXT NOT NULL
    )
  `);

  console.log('Tables created. Checking seed data...');

  // Seed Clients if empty
  const clientCount = await query('SELECT count(*) as count FROM clients');
  if (clientCount[0].count === 0) {
    console.log('Seeding clients...');
    await run("INSERT INTO clients (name, email, subscription_tier) VALUES ('Acme Real Estate', 'alerts@acmere.com', 'ENTERPRISE')");
    await run("INSERT INTO clients (name, email, subscription_tier) VALUES ('Apex Builders', 'compliance@apexbuilders.in', 'PROFESSIONAL')");
    await run("INSERT INTO clients (name, email, subscription_tier) VALUES ('Landmark Properties', 'info@landmarkprop.com', 'BASIC')");
  }

  // Seed Monitored Properties if empty
  const propertyCount = await query('SELECT count(*) as count FROM monitored_properties');
  if (propertyCount[0].count === 0) {
    console.log('Seeding monitored properties...');
    const acme = await get("SELECT id FROM clients WHERE name = 'Acme Real Estate'");
    const apex = await get("SELECT id FROM clients WHERE name = 'Apex Builders'");
    const landmark = await get("SELECT id FROM clients WHERE name = 'Landmark Properties'");

    // Acme Properties
    await run(`
      INSERT INTO monitored_properties (client_id, survey_number, property_number, village, taluk, district, state, location_coords, identifiers)
      VALUES (?, '104/A', 'PLOT-12', 'Varthur', 'East', 'Bengaluru', 'Karnataka', '12.9406, 77.7472', 'Near Varthur Lake')
    `, [acme.id]);
    await run(`
      INSERT INTO monitored_properties (client_id, survey_number, property_number, village, taluk, district, state, location_coords, identifiers)
      VALUES (?, '220', 'SY-220', 'Whitefield', 'East', 'Bengaluru', 'Karnataka', '12.9698, 77.7499', 'Opposite ITPL Main Gate')
    `, [acme.id]);

    // Apex Properties
    await run(`
      INSERT INTO monitored_properties (client_id, survey_number, property_number, village, taluk, district, state, location_coords, identifiers)
      VALUES (?, '45', 'SUR-45', 'Begur', 'South', 'Bengaluru', 'Karnataka', '12.8931, 77.6334', 'Begur Fort road')
    `, [apex.id]);
    await run(`
      INSERT INTO monitored_properties (client_id, survey_number, property_number, village, taluk, district, state, location_coords, identifiers)
      VALUES (?, '82/1', 'SY-82', 'Kengeri', 'West', 'Bengaluru', 'Karnataka', '12.9038, 77.4824', 'Near Kengeri Metro Station')
    `, [apex.id]);

    // Landmark Properties (Basic Tier - Limited)
    await run(`
      INSERT INTO monitored_properties (client_id, survey_number, property_number, village, taluk, district, state, location_coords, identifiers)
      VALUES (?, '15', 'SY-15', 'Yelahanka', 'North', 'Bengaluru', 'Karnataka', '13.1007, 77.5963', 'Yelahanka Hobli')
    `, [landmark.id]);
  }

  console.log('Database initialization complete.');
}

if (require.main === module) {
  initializeDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Initialization failed:', err);
      process.exit(1);
    });
}

module.exports = { initializeDatabase };
