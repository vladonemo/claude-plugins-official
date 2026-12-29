import { describe, expect, test } from 'bun:test'
import { badChannelMessage, dmAliasError, dmUserOf, isBadChannelId } from './targets'

describe('dmUserOf', () => {
  test('uses the only allowed user', () => {
    expect(dmUserOf({ allowFrom: ['1'] })).toBe('1')
  })
  test('refuses to guess between two', () => {
    expect(dmUserOf({ allowFrom: ['1', '2'] })).toBeUndefined()
  })
  test('dmUser picks one of several', () => {
    expect(dmUserOf({ allowFrom: ['1', '2'], dmUser: '2' })).toBe('2')
  })
  test('dmUser cannot reach someone who is not allowed', () => {
    expect(dmUserOf({ allowFrom: ['1'], dmUser: '9' })).toBeUndefined()
    expect(dmAliasError({ allowFrom: ['1'], dmUser: '9' })).toContain('not in allowFrom')
  })
  test('nobody allowed', () => {
    expect(dmUserOf({ allowFrom: [] })).toBeUndefined()
  })
})

test('only id errors count as a bad id', () => {
  expect(isBadChannelId({ code: 10003 })).toBe(true)
  expect(isBadChannelId({ code: 50035 })).toBe(true)
  expect(isBadChannelId({ code: 50001 })).toBe(false) // Missing Access: the id is right
  expect(isBadChannelId(new Error('timeout'))).toBe(false)
  expect(isBadChannelId(null)).toBe(false)
})

test('the message names the ids that would work', () => {
  const m = badChannelMessage('1537', { dmIds: ['1531'], groupIds: ['1526'], dmAliasWorks: true })
  for (const s of ['Unknown Channel', '1537', '"dm"', '1531 (DM)', '1526 (channel)']) {
    expect(m).toContain(s)
  }
  expect(badChannelMessage('1', { dmIds: [], groupIds: [], dmAliasWorks: false })).toContain('newest inbound')
})
