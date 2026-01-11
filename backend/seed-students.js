const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
    connectionString: process.env.DATABASE_URL,
});

const DEPARTMENTS = [
    { code: 'CSE', prefix: '01FE23BCS' },
    { code: 'ENC', prefix: '01FE23BEC' },
    { code: 'CIVIL', prefix: '01FE23BCV' },
    { code: 'MECHANICAL', prefix: '01FE23BMV' },
    { code: 'ROBOTICS', prefix: '01FE23BIR' }
];

const SECTIONS = ['A', 'B', 'C', 'D', 'E', 'F'];

async function seed() {
    try {
        await client.connect();
        console.log('Connected to database');

        // Clear existing students to ensure accurate count and clean state
        await client.query('TRUNCATE TABLE students CASCADE');
        console.log('Cleared existing students');

        const students = [];
        let totalCount = 0;

        // Generate 100 students per department (total 500)
        for (const dept of DEPARTMENTS) {
            for (let i = 1; i <= 100; i++) {
                const pad = String(i).padStart(3, '0');
                const roll = `${dept.prefix}${pad}`;
                const section = SECTIONS[(i - 1) % SECTIONS.length];
                const sem = "6";
                const name = `Student ${dept.code} ${i}`;
                const email = `${roll}@kletech.ac.in`;

                students.push(`('${roll}', '${name}', '${dept.code}', '${sem}', '${section}', '${email}')`);
                totalCount++;
            }
        }

        // Insert in batches of 100
        const batchSize = 100;
        for (let i = 0; i < students.length; i += batchSize) {
            const batch = students.slice(i, i + batchSize);
            const query = `
        INSERT INTO students (roll_number, name, department, semester, section, email)
        VALUES ${batch.join(',\n')}
        ON CONFLICT (roll_number) DO NOTHING;
      `;
            await client.query(query);
            console.log(`Inserted batch ${i / batchSize + 1}`);
        }

        console.log(`Seeded ${totalCount} students successfully`);
    } catch (err) {
        console.error('Error seeding students:', err);
    } finally {
        await client.end();
    }
}

seed();
