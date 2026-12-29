/**
 * Resolving where a tool call is aimed, kept free of Discord and process state
 * so it can be tested without a login.
 *
 * Why it exists: chat_id is a 19-digit number the model retypes on every call,
 * and it can get one wrong. The wrong id then sits in its context and is copied
 * into every retry, while Discord only ever answers "Unknown Channel" — which
 * reads like a broken connection. So: let the common case avoid the number
 * (DM_ALIAS), and make the error name the ids that would have worked.
 */

/** Accepted anywhere a chat id is, meaning "the DM with the configured user". */
export const DM_ALIAS = 'dm'

type DmConfig = { allowFrom: string[]; dmUser?: string }

/**
 * The user DM_ALIAS stands for: dmUser if set, else the only entry in
 * allowFrom. Undefined when that is ambiguous — guessing between two people
 * would deliver one person's message to the other. A dmUser missing from
 * allowFrom is ignored rather than trusted: this picks among allowed users and
 * must never widen who can be reached.
 */
export function dmUserOf(access: DmConfig): string | undefined {
  if (access.dmUser) {
    return access.allowFrom.includes(access.dmUser) ? access.dmUser : undefined
  }
  return access.allowFrom.length === 1 ? access.allowFrom[0] : undefined
}

export function dmAliasError(access: DmConfig): string {
  const why = access.dmUser
    ? `dmUser ${access.dmUser} is not in allowFrom`
    : access.allowFrom.length === 0
      ? 'no user is in allowFrom'
      : `${access.allowFrom.length} users are in allowFrom and dmUser is not set`
  return `"${DM_ALIAS}" does not resolve to one person: ${why}. Pass the chat_id from the inbound message instead.`
}

/** Discord's 10003 Unknown Channel, or 50035 for an id that is not a valid snowflake. */
export function isBadChannelId(err: unknown): boolean {
  const code = (err as { code?: unknown } | null)?.code
  return code === 10003 || code === 50035
}

export function badChannelMessage(
  id: string,
  known: { dmIds: string[]; groupIds: string[]; dmAliasWorks: boolean },
): string {
  const targets = [
    ...(known.dmAliasWorks ? [`"${DM_ALIAS}" (the user's DM)`] : []),
    ...known.dmIds.map(d => `${d} (DM)`),
    ...known.groupIds.map(g => `${g} (channel)`),
  ]
  return (
    `Unknown Channel: Discord has no channel ${id} for this bot. ` +
    `The id is probably mistyped; the connection is fine, and retrying the same id will fail again. ` +
    (targets.length > 0
      ? `Known targets: ${targets.join(', ')}.`
      : 'Copy chat_id from the newest inbound message.')
  )
}
