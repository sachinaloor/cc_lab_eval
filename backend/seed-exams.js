const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
    connectionString: process.env.DATABASE_URL,
});

const DEPARTMENTS = ['CSE', 'ENC', 'CIVIL', 'MECHANICAL', 'ROBOTICS'];

const EXAMS = [
    // CSE Exams
    { course_code: 'CSE301', course_name: 'Operating Systems', dept: 'CSE', date: '2026-05-10', time: '09:30:00' },
    { course_code: 'CSE302', course_name: 'Database Management', dept: 'CSE', date: '2026-05-12', time: '09:30:00' },
    { course_code: 'CSE303', course_name: 'Computer Networks', dept: 'CSE', date: '2026-05-14', time: '09:30:00' },
    { course_code: 'CSE304', course_name: 'Software Engineering', dept: 'CSE', date: '2026-05-16', time: '09:30:00' },

    // ENC Exams
    { course_code: 'ENC301', course_name: 'Digital Signal Processing', dept: 'ENC', date: '2026-05-10', time: '14:00:00' },
    { course_code: 'ENC302', course_name: 'Microcontrollers', dept: 'ENC', date: '2026-05-12', time: '14:00:00' },
    { course_code: 'ENC303', course_name: 'Communication Systems', dept: 'ENC', date: '2026-05-14', time: '14:00:00' },
    { course_code: 'ENC304', course_name: 'VLSI Design', dept: 'ENC', date: '2026-05-16', time: '14:00:00' },

    // CIVIL Exams
    { course_code: 'CVL301', course_name: 'Structural Analysis', dept: 'CIVIL', date: '2026-05-11', time: '09:30:00' },
    { course_code: 'CVL302', course_name: 'Geotechnical Engineering', dept: 'CIVIL', date: '2026-05-13', time: '09:30:00' },
    { course_code: 'CVL303', course_name: 'Fluid Mechanics', dept: 'CIVIL', date: '2026-05-15', time: '09:30:00' },

    // MECHANICAL Exams
    { course_code: 'MEC301', course_name: 'Thermodynamics', dept: 'MECHANICAL', date: '2026-05-11', time: '14:00:00' },
    { course_code: 'MEC302', course_name: 'Machine Design', dept: 'MECHANICAL', date: '2026-05-13', time: '14:00:00' },
    { course_code: 'MEC303', course_name: 'Manufacturing Process', dept: 'MECHANICAL', date: '2026-05-15', time: '14:00:00' },

    // ROBOTICS Exams
    { course_code: 'ROB301', course_name: 'Kinematics', dept: 'ROBOTICS', date: '2026-05-10', time: '09:30:00' },
    { course_code: 'ROB302', course_name: 'Sensors and Actuators', dept: 'ROBOTICS', date: '2026-05-12', time: '09:30:00' },
    { course_code: 'ROB303', course_name: 'AI for Robotics', dept: 'ROBOTICS', date: '2026-05-14', time: '09:30:00' }
];

async function seed() {
    try {
        await client.connect();
        console.log('Connected to database');

        // Clear existing exams
        await client.query('TRUNCATE TABLE exams CASCADE');
        console.log('Cleared existing exams');

        const values = EXAMS.map(e =>
            `('${e.course_code}', '${e.course_name}', '${e.date}', '${e.time}', '${e.dept}', '6', 180)`
        ).join(',\n');

        const query = `
      INSERT INTO exams (course_code, course_name, exam_date, exam_time, department, semester, duration_minutes)
      VALUES ${values};
    `;

        await client.query(query);
        console.log(`Seeded ${EXAMS.length} exams successfully`);

    } catch (err) {
        console.error('Error seeding exams:', err);
    } finally {
        await client.end();
    }
}

seed();
