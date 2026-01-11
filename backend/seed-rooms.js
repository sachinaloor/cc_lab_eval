const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
    connectionString: process.env.DATABASE_URL,
});

const BUILDINGS = [
    { name: 'Main Building', code: 'MAIN' },
    { name: 'CSE Building', code: 'CSE' },
    { name: 'EC Building', code: 'EC' },
    { name: 'MECH Building', code: 'MECH' },
    { name: 'IR Building', code: 'IR' }
];

async function seed() {
    try {
        await client.connect();
        console.log('Connected to database');

        // Clear existing rooms
        await client.query('TRUNCATE TABLE rooms CASCADE');
        console.log('Cleared existing rooms');

        const rooms = [];

        for (const b of BUILDINGS) {
            // Floor 1
            rooms.push({
                room_number: `${b.code}-101`,
                building: b.name,
                floor: '1',
                capacity: 30,
                rows: 5,
                columns: 6
            });
            rooms.push({
                room_number: `${b.code}-102`,
                building: b.name,
                floor: '1',
                capacity: 40,
                rows: 5,
                columns: 8
            });

            // Floor 2
            rooms.push({
                room_number: `${b.code}-201`,
                building: b.name,
                floor: '2',
                capacity: 50,
                rows: 5,
                columns: 10
            });
            rooms.push({
                room_number: `${b.code}-202`,
                building: b.name,
                floor: '2',
                capacity: 60,
                rows: 6,
                columns: 10
            });
        }

        const values = rooms.map(r =>
            `('${r.room_number}', '${r.building}', '${r.floor}', ${r.capacity}, ${r.rows}, ${r.columns})`
        ).join(',\n');

        const query = `
      INSERT INTO rooms (room_number, building, floor, capacity, rows, columns)
      VALUES ${values};
    `;

        await client.query(query);
        console.log(`Seeded ${rooms.length} rooms successfully`);

    } catch (err) {
        console.error('Error seeding rooms:', err);
    } finally {
        await client.end();
    }
}

seed();
