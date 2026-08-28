const path = require('path');

class MockOCRProvider {
  constructor() {
    this.name = 'MockOCR';
    // Registry of mock newspaper pages and their simulated OCR results
    this.mockDatabase = {
      'page_varthur_court.jpg': {
        text: `PUBLIC NOTICE
IN THE COURT OF THE CIVIL JUDGE (SENIOR DIVISION), BENGALURU RURAL
OS No: 405/2026

Notice is hereby given to the general public that our client, Apex Builders, has entered into an agreement to purchase the schedule property.
SCHEDULE PROPERTY:
All that piece and parcel of land bearing Survey No. 104/A (measuring 2 Acres 15 Guntas) situated at Varthur Village, Varthur Hobli, Bengaluru East Taluk, Bengaluru District, Karnataka.
Any person having any claim, title, interest, mortgage, or objection in respect of the schedule property is hereby required to file their objections in writing within 14 days of this notice.
Advocate: R. K. Prasad & Associates, Bengaluru.
Date: 24th August 2026.`,
        confidence: 0.96,
        layout: [
          { text: "PUBLIC NOTICE", x: 100, y: 50, w: 200, h: 30 },
          { text: "IN THE COURT OF THE CIVIL JUDGE", x: 80, y: 100, w: 240, h: 20 },
          { text: "OS No: 405/2026", x: 150, y: 130, w: 100, h: 20 },
          { text: "Survey No. 104/A", x: 90, y: 250, w: 150, h: 20 },
          { text: "Varthur Village", x: 90, y: 280, w: 120, h: 20 }
        ]
      },
      'page_whitefield_dispute.jpg': {
        text: `GOVERNMENT OF KARNATAKA
REVENUE DEPARTMENT - SURVEY AND LAND RECORDS DEPARTMENT
PROHIBITION OF SALE & ENCROACHMENT ALERT

It is hereby notified that the land situated in Survey No. 220 of Whitefield Village, Bengaluru East Taluk, has been identified as Government Tank Bed Area (Kere Angala). 
Any unauthorized construction or encroachment in Survey No. 220 is illegal. Further, any registration of sale or lease of plots in this survey number is prohibited under Section 67 of the Karnataka Land Revenue Act, 1964.
By Order: Tahsildar, Bengaluru East Taluk.
Date: 22nd August 2026.`,
        confidence: 0.94,
        layout: [
          { text: "GOVERNMENT OF KARNATAKA", x: 120, y: 40, w: 180, h: 25 },
          { text: "PROHIBITION OF SALE", x: 100, y: 80, w: 200, h: 30 },
          { text: "Survey No. 220", x: 90, y: 150, w: 110, h: 20 },
          { text: "Whitefield Village", x: 90, y: 180, w: 130, h: 20 }
        ]
      },
      'page_general_news.jpg': {
        text: `BENGALURU WEATHER REPORT
The city of Bengaluru experienced moderate to heavy rainfall on Monday evening. The meteorological department has predicted cloudy skies with intermittent thundershowers for the next 48 hours. 
Residents are advised to plan commutes accordingly. Traffic blockages were reported near Outer Ring Road and Silk Board junction.
Temperature: Max 28°C, Min 20°C.`,
        confidence: 0.98,
        layout: [
          { text: "WEATHER REPORT", x: 110, y: 50, w: 150, h: 25 }
        ]
      }
    };
  }

  async extractText(imagePath) {
    const filename = path.basename(imagePath);
    const mockData = this.mockDatabase[filename] || this.getDefaultResult(filename);
    return {
      text: mockData.text,
      confidence: mockData.confidence
    };
  }

  async extractLayout(imagePath) {
    const filename = path.basename(imagePath);
    const mockData = this.mockDatabase[filename] || this.getDefaultResult(filename);
    return {
      text: mockData.text,
      layout: mockData.layout,
      confidence: mockData.confidence
    };
  }

  getDefaultResult(filename) {
    return {
      text: `MOCK DOCUMENT TEXT FOR: ${filename}\nNo land dispute indicators found in this default file. General news text.`,
      confidence: 0.90,
      layout: []
    };
  }
}

module.exports = MockOCRProvider;
