import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quota, validate } from '../src/domain/logic.js';
test('anchored quota does not reset at midnight', () => { const start = '2026-12-14T23:55:00+07:00'; assert.equal(quota(start, 3, +new Date('2026-12-15T00:01:00+07:00')).used, 3); assert.equal(quota(start, 3, +new Date('2026-12-15T23:55:00+07:00')).used, 0); });
test('valid DNS', () => assert.equal(validate('Demo', 'A', '1.1.1.1').label, 'demo'));
test('reject invalid and reserved', () => { assert.throws(() => validate('admin', 'A', '1.1.1.1')); assert.throws(() => validate('demo', 'A', 'bad')); });
