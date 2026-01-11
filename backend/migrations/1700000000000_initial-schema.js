/* eslint-disable camelcase */

exports.shorthands = undefined;

exports.up = pgm => {
    pgm.createTable('users', {
        id: 'id',
        name: { type: 'varchar(255)', notNull: true },
        email: { type: 'varchar(255)', notNull: true, unique: true },
        password_hash: { type: 'varchar(255)', notNull: true },
        role: { type: 'varchar(50)', default: 'user' },
    }, { ifNotExists: true });

    pgm.createTable('students', {
        id: 'id',
        roll_number: { type: 'varchar(50)', notNull: true, unique: true },
        name: { type: 'varchar(255)', notNull: true },
        department: { type: 'varchar(100)', notNull: true },
        semester: { type: 'varchar(20)', notNull: true },
        section: { type: 'varchar(20)' },
        email: { type: 'varchar(255)' },
    }, { ifNotExists: true });

    pgm.createTable('rooms', {
        id: 'id',
        room_number: { type: 'varchar(50)', notNull: true, unique: true },
        building: { type: 'varchar(100)' },
        floor: { type: 'varchar(20)' },
        capacity: { type: 'integer', notNull: true },
        rows: { type: 'integer' },
        columns: { type: 'integer' },
    }, { ifNotExists: true });

    pgm.createTable('exams', {
        id: 'id',
        course_code: { type: 'varchar(50)', notNull: true },
        course_name: { type: 'varchar(255)', notNull: true },
        exam_date: { type: 'date', notNull: true },
        exam_time: { type: 'time', notNull: true },
        department: { type: 'varchar(100)', notNull: true },
        semester: { type: 'varchar(20)', notNull: true },
        duration_minutes: { type: 'integer', notNull: true },
    }, { ifNotExists: true });

    pgm.createTable('seat_allocations', {
        id: 'id',
        exam_id: {
            type: 'integer',
            references: '"exams"',
            onDelete: 'CASCADE',
        },
        student_id: {
            type: 'integer',
            references: '"students"',
            onDelete: 'CASCADE',
        },
        room_id: {
            type: 'integer',
            references: '"rooms"',
            onDelete: 'CASCADE',
        },
        seat_number: { type: 'integer', notNull: true },
        seat_row: { type: 'integer' },
        seat_col: { type: 'integer' },
    }, { ifNotExists: true });
};

exports.down = pgm => {
    pgm.dropTable('seat_allocations');
    pgm.dropTable('exams');
    pgm.dropTable('rooms');
    pgm.dropTable('students');
    pgm.dropTable('users');
};
