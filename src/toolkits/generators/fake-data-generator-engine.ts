/**
 * Fake Data & Mock Identity Generator Engine
 * Realistic synthetic dataset generator adhering strictly to zero-emoji policy,
 * Luhn checksum algorithm for valid test credit cards, and multi-format exports (JSON, CSV, SQL, Plain Text).
 */

export type FakeDataType =
  | 'person'
  | 'names'
  | 'emails'
  | 'addresses'
  | 'phones'
  | 'cards'
  | 'companies'
  | 'dates';

export interface FakePersonRecord {
  id: string;
  fullName: string;
  firstName: string;
  lastName: string;
  title: string;
  gender: string;
  initials: string;
  email: string;
  username: string;
  phone: string;
  e164Phone: string;
  street: string;
  unit: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  fullAddress: string;
  companyName: string;
  department: string;
  jobTitle: string;
  cardBrand: string;
  cardNumber: string;
  formattedCardNumber: string;
  maskedCardNumber: string;
  cardExpiry: string;
  cardCvv: string;
  dobIso: string;
  age: number;
  ipv4: string;
  macAddress: string;
  uuid: string;
}

export interface FakeDataGeneratorOptions {
  type?: FakeDataType;
  count?: number;
  locale?: string;
  includeSql?: boolean;
}

export interface FakeDataGeneratorData {
  type: FakeDataType;
  count: number;
  records: FakePersonRecord[];
  rawList: string[];
  jsonOutput: string;
  csvOutput: string;
  sqlOutput: string;
  payloadSizeKb: number;
  summary: {
    totalRecords: number;
    dataType: string;
    generatedAt: string;
  };
}

export interface FakeDataResult {
  output: string;
  data: FakeDataGeneratorData;
}

// ==========================================
// REALISTIC SYNTHETIC VOCABULARIES
// ==========================================

const FIRST_NAMES_MALE = [
  'James', 'John', 'Robert', 'Michael', 'William', 'David', 'Richard', 'Joseph', 'Thomas', 'Charles',
  'Daniel', 'Matthew', 'Anthony', 'Donald', 'Mark', 'Paul', 'Steven', 'Andrew', 'Kenneth', 'Joshua',
  'Kevin', 'Brian', 'George', 'Timothy', 'Ronald', 'Edward', 'Jason', 'Jeffrey', 'Ryan', 'Jacob',
  'Gary', 'Nicholas', 'Eric', 'Jonathan', 'Stephen', 'Larry', 'Justin', 'Scott', 'Brandon', 'Benjamin',
  'Alexander', 'Liam', 'Noah', 'Oliver', 'Elijah', 'Lucas', 'Mason', 'Ethan', 'Aiden', 'Logan',
  'Mateo', 'Arjun', 'Rohan', 'Kenji', 'Hiroshi', 'Sven', 'Lars', 'Jean', 'Pierre', 'Carlos'
];

const FIRST_NAMES_FEMALE = [
  'Mary', 'Patricia', 'Jennifer', 'Linda', 'Elizabeth', 'Barbara', 'Susan', 'Jessica', 'Sarah', 'Karen',
  'Lisa', 'Nancy', 'Betty', 'Margaret', 'Sandra', 'Ashley', 'Kimberly', 'Emily', 'Donna', 'Michelle',
  'Carol', 'Amanda', 'Melissa', 'Deborah', 'Stephanie', 'Rebecca', 'Sharon', 'Laura', 'Cynthia', 'Kathleen',
  'Amy', 'Shirley', 'Angela', 'Helen', 'Anna', 'Brenda', 'Pamela', 'Nicole', 'Emma', 'Olivia',
  'Ava', 'Sophia', 'Isabella', 'Mia', 'Charlotte', 'Amelia', 'Harper', 'Evelyn', 'Abigail', 'Emily',
  'Priya', 'Ananya', 'Aoi', 'Yuki', 'Astrid', 'Freja', 'Marie', 'Camille', 'Sofia', 'Elena'
];

const LAST_NAMES = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez',
  'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin',
  'Lee', 'Perez', 'Thompson', 'White', 'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson',
  'Walker', 'Young', 'Allen', 'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill', 'Flores',
  'Green', 'Adams', 'Nelson', 'Baker', 'Hall', 'Rivera', 'Campbell', 'Mitchell', 'Carter', 'Roberts',
  'Patel', 'Sharma', 'Tanaka', 'Sato', 'Lindqvist', 'Dubois', 'Mueller', 'Schmidt', 'Rossi', 'Venkatesh'
];

const TITLES_MALE = ['Mr.', 'Dr.', 'Prof.'];
const TITLES_FEMALE = ['Ms.', 'Dr.', 'Prof.', 'Mrs.'];

const STREET_NAMES = [
  'Market Street', 'Main Street', 'Broadway', 'Oak Avenue', 'Maple Drive', 'Washington Boulevard',
  'Lakeview Terrace', 'Cedar Lane', 'Park Avenue', 'Pine Street', 'Highland Road', 'Sunset Boulevard',
  'Elm Street', 'Chestnut Way', 'River Road', 'Springfield Avenue', 'Lexington Avenue', 'Beacon Street',
  'Franklin Boulevard', 'Mission Street', 'Peachtree Street', 'Michigan Avenue', 'Grand Avenue', 'Penn Avenue'
];

const CITIES_DATA = [
  { city: 'San Francisco', state: 'CA', zipBase: 94102 },
  { city: 'New York', state: 'NY', zipBase: 10001 },
  { city: 'Seattle', state: 'WA', zipBase: 98101 },
  { city: 'Austin', state: 'TX', zipBase: 78701 },
  { city: 'Boston', state: 'MA', zipBase: 2108 },
  { city: 'Chicago', state: 'IL', zipBase: 60601 },
  { city: 'Los Angeles', state: 'CA', zipBase: 90001 },
  { city: 'Denver', state: 'CO', zipBase: 80202 },
  { city: 'Atlanta', state: 'GA', zipBase: 30303 },
  { city: 'Miami', state: 'FL', zipBase: 33101 },
  { city: 'Toronto', state: 'ON', zipBase: 0 },
  { city: 'London', state: 'UK', zipBase: 0 },
  { city: 'Berlin', state: 'BE', zipBase: 10115 },
  { city: 'Tokyo', state: 'TY', zipBase: 1000001 }
];

const COMPANY_PREFIXES = [
  'Apex', 'Quantum', 'Nexus', 'Starlight', 'Cloudflare', 'Axiom', 'Horizon', 'Synapse',
  'Cortex', 'Vector', 'Pinnacle', 'Vanguard', 'Hyperion', 'Prism', 'Omni', 'Sentry',
  'Strata', 'Pulse', 'Cipher', 'Vortex', 'Aether', 'Cobalt', 'Krypton', 'Zenith'
];

const COMPANY_SUFFIXES = [
  'Technologies', 'Labs', 'Systems', 'Solutions', 'Networks', 'Dynamics', 'Capital',
  'Software', 'Holdings', 'Data Group', 'Security', 'Industries', 'Ventures', 'Robotics'
];

const DEPARTMENTS = [
  'Engineering',
  'Product',
  'Security & Compliance',
  'Cloud Infrastructure',
  'Data Science & AI',
  'Design & UX',
  'Developer Relations',
  'Quality Assurance',
  'Operations',
  'Finance & Strategy'
];

const JOB_TITLES = [
  'Senior Software Engineer',
  'Staff Security Architect',
  'Principal Systems Engineer',
  'Lead Product Designer',
  'Cloud Infrastructure Architect',
  'Engineering Manager',
  'Site Reliability Engineer',
  'Data Platform Lead',
  'Full Stack Developer',
  'Security Research Analyst',
  'DevOps Consultant',
  'Head of Developer Experience'
];

const DOMAINS = [
  'example.com',
  'keyora.dev',
  'techpulse.io',
  'cloudmatrix.net',
  'quantumcore.org',
  'synthetix.app',
  'nexusflow.tech',
  'vectordata.co'
];

// ==========================================
// CRYPTOGRAPHIC / PRNG HELPERS
// ==========================================

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randPick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generatePseudoUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function generateIPv4(): string {
  const privateBlocks = [
    () => `192.168.${randInt(0, 254)}.${randInt(1, 254)}`,
    () => `10.${randInt(0, 254)}.${randInt(0, 254)}.${randInt(1, 254)}`,
    () => `172.${randInt(16, 31)}.${randInt(0, 254)}.${randInt(1, 254)}`,
    () => `${randInt(24, 216)}.${randInt(1, 254)}.${randInt(1, 254)}.${randInt(1, 254)}`
  ];
  return randPick(privateBlocks)();
}

function generateMacAddress(): string {
  const hex = '0123456789ABCDEF';
  const parts: string[] = [];
  for (let i = 0; i < 6; i++) {
    parts.push(hex[randInt(0, 15)] + hex[randInt(0, 15)]);
  }
  return parts.join(':');
}

/**
 * Generate a cryptographically and mathematically valid Luhn credit card number.
 * Supported brands: Visa (16 digits), Mastercard (16 digits), Amex (15 digits), Discover (16 digits).
 */
export function generateLuhnCard(): {
  brand: string;
  number: string;
  formattedNumber: string;
  masked: string;
  expiry: string;
  cvv: string;
} {
  const brands = [
    { name: 'Visa', prefixes: ['4'], length: 16 },
    { name: 'Mastercard', prefixes: ['51', '52', '53', '54', '55'], length: 16 },
    { name: 'American Express', prefixes: ['34', '37'], length: 15 },
    { name: 'Discover', prefixes: ['6011'], length: 16 }
  ];

  const brand = randPick(brands);
  const prefix = randPick(brand.prefixes);

  let partial = prefix;
  while (partial.length < brand.length - 1) {
    partial += String(randInt(0, 9));
  }

  // Calculate Luhn check digit
  let sum = 0;
  for (let i = 0; i < partial.length; i++) {
    let digit = parseInt(partial[partial.length - 1 - i], 10);
    // Double every second digit from the right (which is index 0 here because check digit is index -1)
    if (i % 2 === 0) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  const fullNumber = partial + String(checkDigit);

  // Formatted unmasked number (Amex: 4-6-5, others: 4-4-4-4)
  const formattedNumber = brand.length === 15
    ? fullNumber.replace(/(\d{4})(\d{6})(\d{5})/, '$1 $2 $3')
    : fullNumber.replace(/(\d{4})(?=\d)/g, '$1 ');

  // Masked format
  const last4 = fullNumber.slice(-4);
  const masked = brand.length === 15
    ? `•••• •••••• •${last4}`
    : `•••• •••• •••• ${last4}`;

  // Expiration: 1 to 5 years from now
  const currentYear = new Date().getFullYear() % 100;
  const expMonth = String(randInt(1, 12)).padStart(2, '0');
  const expYear = String(currentYear + randInt(1, 5)).padStart(2, '0');
  const expiry = `${expMonth}/${expYear}`;

  // CVV: 4 digits for Amex, 3 digits for others
  const cvv = brand.name === 'American Express'
    ? String(randInt(1000, 9999))
    : String(randInt(100, 999));

  return {
    brand: brand.name,
    number: fullNumber,
    formattedNumber,
    masked,
    expiry,
    cvv
  };
}

/**
 * Generate a single comprehensive synthetic person record.
 */
export function generateSinglePerson(index: number): FakePersonRecord {
  const isMale = Math.random() < 0.5;
  const firstName = isMale ? randPick(FIRST_NAMES_MALE) : randPick(FIRST_NAMES_FEMALE);
  const lastName = randPick(LAST_NAMES);
  const title = isMale ? randPick(TITLES_MALE) : randPick(TITLES_FEMALE);
  const gender = isMale ? 'Male' : 'Female';
  const initials = `${firstName[0]}${lastName[0]}`;
  const fullName = `${title} ${firstName} ${lastName}`;

  // Clean strings for handles and emails
  const cleanFirst = firstName.toLowerCase().replace(/[^a-z]/g, '');
  const cleanLast = lastName.toLowerCase().replace(/[^a-z]/g, '');
  const domain = randPick(DOMAINS);
  const handleSuffix = randInt(10, 999);
  const username = `${cleanFirst}_${cleanLast}${handleSuffix}`;
  const email = `${cleanFirst}.${cleanLast}${randInt(1, 99)}@${domain}`;

  // Phone numbers (NANP)
  const areaCode = randInt(201, 989);
  const centralOffice = randInt(201, 989);
  const lineNum = String(randInt(1000, 9999));
  const phone = `(${areaCode}) ${centralOffice}-${lineNum}`;
  const e164Phone = `+1${areaCode}${centralOffice}${lineNum}`;

  // Address
  const cityData = randPick(CITIES_DATA);
  const streetNum = randInt(100, 9999);
  const streetName = randPick(STREET_NAMES);
  const hasUnit = Math.random() < 0.35;
  const unit = hasUnit ? `Apt ${randInt(1, 40)}${randPick(['A', 'B', 'C', 'D'])}` : '';
  const street = hasUnit ? `${streetNum} ${streetName}, ${unit}` : `${streetNum} ${streetName}`;
  const postalCode = cityData.zipBase > 0
    ? String(cityData.zipBase + randInt(0, 99)).padStart(5, '0')
    : 'EC1A 1BB';
  const country = cityData.state === 'ON' ? 'Canada' : cityData.state === 'UK' ? 'United Kingdom' : cityData.state === 'BE' ? 'Germany' : cityData.state === 'TY' ? 'Japan' : 'United States';
  const fullAddress = `${street}, ${cityData.city}, ${cityData.state} ${postalCode}, ${country}`;

  // Company & Role
  const companyName = `${randPick(COMPANY_PREFIXES)} ${randPick(COMPANY_SUFFIXES)}`;
  const department = randPick(DEPARTMENTS);
  const jobTitle = randPick(JOB_TITLES);

  // Financial
  const card = generateLuhnCard();

  // Date of Birth & Age
  const currentYear = new Date().getFullYear();
  const birthYear = currentYear - randInt(21, 65);
  const birthMonth = randInt(0, 11);
  const birthDay = randInt(1, 28);
  const dob = new Date(Date.UTC(birthYear, birthMonth, birthDay));
  const dobIso = dob.toISOString().split('T')[0];
  const age = currentYear - birthYear;

  // Internet & Identifiers
  const ipv4 = generateIPv4();
  const macAddress = generateMacAddress();
  const uuid = generatePseudoUUID();
  const id = `usr_${cleanFirst[0]}${cleanLast.slice(0, 3)}_${randInt(1000, 9999)}_${index + 1}`;

  return {
    id,
    fullName,
    firstName,
    lastName,
    title,
    gender,
    initials,
    email,
    username,
    phone,
    e164Phone,
    street,
    unit,
    city: cityData.city,
    state: cityData.state,
    postalCode,
    country,
    fullAddress,
    companyName,
    department,
    jobTitle,
    cardBrand: card.brand,
    cardNumber: card.number,
    formattedCardNumber: card.formattedNumber,
    maskedCardNumber: card.masked,
    cardExpiry: card.expiry,
    cardCvv: card.cvv,
    dobIso,
    age,
    ipv4,
    macAddress,
    uuid
  };
}

// ==========================================
// EXPORTERS: JSON, CSV, SQL, PLAIN TEXT
// ==========================================

export function formatAsCSV(records: FakePersonRecord[], type: FakeDataType): string {
  if (type === 'names') {
    const rows = ['Title,First Name,Last Name,Full Name,Gender'];
    for (const r of records) {
      rows.push(`"${r.title}","${r.firstName}","${r.lastName}","${r.fullName}","${r.gender}"`);
    }
    return rows.join('\n');
  }

  if (type === 'emails') {
    const rows = ['Email,Username,Full Name'];
    for (const r of records) {
      rows.push(`"${r.email}","${r.username}","${r.fullName}"`);
    }
    return rows.join('\n');
  }

  if (type === 'addresses') {
    const rows = ['Street,City,State,Postal Code,Country,Full Address'];
    for (const r of records) {
      rows.push(`"${r.street}","${r.city}","${r.state}","${r.postalCode}","${r.country}","${r.fullAddress}"`);
    }
    return rows.join('\n');
  }

  if (type === 'phones') {
    const rows = ['Phone,E164,Full Name'];
    for (const r of records) {
      rows.push(`"${r.phone}","${r.e164Phone}","${r.fullName}"`);
    }
    return rows.join('\n');
  }

  if (type === 'cards') {
    const rows = ['Card Brand,Card Number,Formatted Number,Expiry,CVV,Cardholder'];
    for (const r of records) {
      rows.push(`"${r.cardBrand}","${r.cardNumber}","${r.formattedCardNumber}","${r.cardExpiry}","${r.cardCvv}","${r.firstName} ${r.lastName}"`);
    }
    return rows.join('\n');
  }

  if (type === 'companies') {
    const rows = ['Company Name,Department,Job Title,Employee'];
    for (const r of records) {
      rows.push(`"${r.companyName}","${r.department}","${r.jobTitle}","${r.fullName}"`);
    }
    return rows.join('\n');
  }

  if (type === 'dates') {
    const rows = ['ISO Date,Age,Full Name'];
    for (const r of records) {
      rows.push(`"${r.dobIso}",${r.age},"${r.fullName}"`);
    }
    return rows.join('\n');
  }

  // Full person schema
  const headers = [
    'ID', 'Title', 'First Name', 'Last Name', 'Full Name', 'Gender', 'Email',
    'Username', 'Phone', 'E164 Phone', 'Street', 'City', 'State', 'Postal Code',
    'Country', 'Company', 'Department', 'Job Title', 'Card Brand', 'Card Number',
    'Card Expiry', 'Card CVV', 'Date of Birth', 'Age', 'IPv4', 'MAC Address', 'UUID'
  ];
  const rows = [headers.join(',')];

  for (const r of records) {
    const cols = [
      `"${r.id}"`, `"${r.title}"`, `"${r.firstName}"`, `"${r.lastName}"`, `"${r.fullName}"`,
      `"${r.gender}"`, `"${r.email}"`, `"${r.username}"`, `"${r.phone}"`, `"${r.e164Phone}"`,
      `"${r.street}"`, `"${r.city}"`, `"${r.state}"`, `"${r.postalCode}"`, `"${r.country}"`,
      `"${r.companyName}"`, `"${r.department}"`, `"${r.jobTitle}"`, `"${r.cardBrand}"`,
      `"${r.cardNumber}"`, `"${r.cardExpiry}"`, `"${r.cardCvv}"`, `"${r.dobIso}"`,
      r.age, `"${r.ipv4}"`, `"${r.macAddress}"`, `"${r.uuid}"`
    ];
    rows.push(cols.join(','));
  }

  return rows.join('\n');
}

export function formatAsSQL(records: FakePersonRecord[], type: FakeDataType): string {
  const tableName = type === 'cards' ? 'fake_cards' : type === 'companies' ? 'fake_companies' : 'synthetic_users';
  const statements: string[] = [
    `-- Synthetic Dataset: ${type.toUpperCase()} (${records.length} records)`,
    `-- Generated with Keyora Cryptographic Toolkit`,
    ''
  ];

  if (type === 'cards') {
    statements.push(`CREATE TABLE IF NOT EXISTS ${tableName} (`);
    statements.push(`  id VARCHAR(64) PRIMARY KEY,`);
    statements.push(`  cardholder VARCHAR(128) NOT NULL,`);
    statements.push(`  brand VARCHAR(32) NOT NULL,`);
    statements.push(`  card_number VARCHAR(20) NOT NULL,`);
    statements.push(`  expiry VARCHAR(8) NOT NULL,`);
    statements.push(`  cvv VARCHAR(4) NOT NULL`);
    statements.push(`);\n`);

    for (const r of records) {
      statements.push(
        `INSERT INTO ${tableName} (id, cardholder, brand, card_number, expiry, cvv) VALUES ('${r.id}', '${r.firstName} ${r.lastName}', '${r.cardBrand}', '${r.cardNumber}', '${r.cardExpiry}', '${r.cardCvv}');`
      );
    }
    return statements.join('\n');
  }

  statements.push(`CREATE TABLE IF NOT EXISTS ${tableName} (`);
  statements.push(`  id VARCHAR(64) PRIMARY KEY,`);
  statements.push(`  full_name VARCHAR(128) NOT NULL,`);
  statements.push(`  email VARCHAR(128) NOT NULL UNIQUE,`);
  statements.push(`  phone VARCHAR(32),`);
  statements.push(`  city VARCHAR(64),`);
  statements.push(`  company VARCHAR(128),`);
  statements.push(`  job_title VARCHAR(128),`);
  statements.push(`  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`);
  statements.push(`);\n`);

  for (const r of records) {
    const escName = r.fullName.replace(/'/g, "''");
    const escCompany = r.companyName.replace(/'/g, "''");
    const escJob = r.jobTitle.replace(/'/g, "''");
    statements.push(
      `INSERT INTO ${tableName} (id, full_name, email, phone, city, company, job_title) VALUES ('${r.id}', '${escName}', '${r.email}', '${r.phone}', '${r.city}', '${escCompany}', '${escJob}');`
    );
  }

  return statements.join('\n');
}

/**
 * Main engine entrypoint: generate synthetic data with rich analytics and plain-text output.
 */
export function generateFakeDataWithAnalysis(options: FakeDataGeneratorOptions = {}): FakeDataResult {
  const type = options.type || 'person';
  const count = Math.max(1, Math.min(50, options.count ?? 5));

  const records: FakePersonRecord[] = [];
  for (let i = 0; i < count; i++) {
    records.push(generateSinglePerson(i));
  }

  // Extract rawList based on type
  let rawList: string[] = [];
  switch (type) {
    case 'names':
      rawList = records.map((r) => r.fullName);
      break;
    case 'emails':
      rawList = records.map((r) => r.email);
      break;
    case 'addresses':
      rawList = records.map((r) => r.fullAddress);
      break;
    case 'phones':
      rawList = records.map((r) => r.phone);
      break;
    case 'cards':
      rawList = records.map((r) => `${r.cardBrand}: ${r.formattedCardNumber} (Exp: ${r.cardExpiry} CVV: ${r.cardCvv})`);
      break;
    case 'companies':
      rawList = records.map((r) => `${r.companyName} (${r.department} - ${r.jobTitle})`);
      break;
    case 'dates':
      rawList = records.map((r) => `${r.dobIso} (Age: ${r.age})`);
      break;
    case 'person':
    default:
      rawList = records.map(
        (r) => `${r.fullName} | ${r.email} | ${r.phone} | ${r.city}, ${r.state} | ${r.companyName}`
      );
      break;
  }

  // JSON output
  let jsonOutput = '';
  if (type === 'person') {
    jsonOutput = JSON.stringify(records, null, 2);
  } else if (type === 'cards') {
    const cardObjects = records.map((r) => ({
      brand: r.cardBrand,
      number: r.cardNumber,
      formattedNumber: r.formattedCardNumber,
      expiry: r.cardExpiry,
      cvv: r.cardCvv,
      cardholder: `${r.firstName} ${r.lastName}`
    }));
    jsonOutput = JSON.stringify(cardObjects, null, 2);
  } else if (type === 'names') {
    const nameObjects = records.map((r) => ({
      title: r.title,
      firstName: r.firstName,
      lastName: r.lastName,
      fullName: r.fullName,
      gender: r.gender
    }));
    jsonOutput = JSON.stringify(nameObjects, null, 2);
  } else {
    jsonOutput = JSON.stringify(rawList, null, 2);
  }

  // CSV output
  const csvOutput = formatAsCSV(records, type);

  // SQL output
  const sqlOutput = formatAsSQL(records, type);

  // Calculate payload size
  const payloadSizeKb = Math.round((new Blob([jsonOutput]).size / 1024) * 10) / 10;

  // Format clean plain-text report with dynamic \n\n dividers
  const lines: string[] = [];
  lines.push('SYNTHETIC DATASET REPORT');
  lines.push('');
  lines.push('SUMMARY');
  lines.push(`  Data Mode:       ${type.toUpperCase()}`);
  lines.push(`  Record Count:    ${count}`);
  lines.push(`  Payload Size:    ${payloadSizeKb} KB`);
  lines.push(`  Generated At:    ${new Date().toISOString()}`);
  lines.push('\n\n');

  lines.push('DATA RECORDS');
  rawList.forEach((item, idx) => {
    lines.push(`  [${String(idx + 1).padStart(2, '0')}]  ${item}`);
  });
  lines.push('\n\n');

  lines.push('EXPORT FORMATS AVAILABLE');
  lines.push('  JSON Array:      Formatted multi-attribute JSON');
  lines.push('  RFC 4180 CSV:    Standard comma-separated table');
  lines.push('  SQL DDL/INSERT:  Standard SQL schema and insert queries');

  const textOutput = lines.join('\n');

  return {
    output: textOutput,
    data: {
      type,
      count,
      records,
      rawList,
      jsonOutput,
      csvOutput,
      sqlOutput,
      payloadSizeKb,
      summary: {
        totalRecords: count,
        dataType: type,
        generatedAt: new Date().toISOString()
      }
    }
  };
}
