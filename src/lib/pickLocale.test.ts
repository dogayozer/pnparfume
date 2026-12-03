import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pickLocale } from './pickLocale'

const dict = { tr: 'a', en: 'b', ar: 'c', mk: 'd' }

test('mk varsa mk döner', () => assert.equal(pickLocale(dict, 'mk'), 'd'))
test('sq yoksa en döner', () => assert.equal(pickLocale(dict, 'sq'), 'b'))
test('tr varsa tr döner', () => assert.equal(pickLocale(dict, 'tr'), 'a'))
