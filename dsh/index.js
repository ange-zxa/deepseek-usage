export const name = 'dsh-deepseek-usage';
export const inject = ['connection', 'deepseekAuth'];
const endpoint = 'https://api.deepseek.com/user/balance';

function isAmount(value) {
  return typeof value === 'string' && /^-?\d{1,20}(?:\.\d{1,12})?$/.test(value);
}

// Only forward validated display fields. Never relay API errors or credentials.
export async function query(auth, send = fetch) {
  try {
    const signal = AbortSignal.timeout(10000);
    const grant = await auth.authorize({
      consumer: name, accepts: ['api-key'], billing: 'api-key', destination: { url: endpoint },
    }, signal);
    if (grant?.kind !== 'api-key' || grant.endpoint !== endpoint || !grant.headers.authorization) {
      return { error: 'configure' };
    }
    const response = await send(endpoint, {
      headers: { authorization: grant.headers.authorization }, redirect: 'error', signal,
    });
    if (!response.ok) {
      await response.body?.cancel();
      if ([401, 403].includes(response.status)) return { error: 'configure' };
      return { error: response.status === 429 ? 'limit' : 'network' };
    }
    const body = await response.json();
    if (typeof body.is_available !== 'boolean') return { error: 'format' };
    const row = body.balance_infos?.[0];
    if (!row && !body.is_available) return { error: 'unavailable' };
    if (!['CNY', 'USD'].includes(row?.currency)) return { error: 'format' };
    if (![row.total_balance, row.topped_up_balance, row.granted_balance].every(isAmount)) return { error: 'format' };
    return {
      available: body.is_available, currency: row.currency, total: row.total_balance,
      topped: row.topped_up_balance, granted: row.granted_balance,
    };
  } catch (err) {
    return { error: err?.code === 'INVALID_CREDENTIAL' ? 'configure' : 'network' };
  }
}

export function apply(ctx) {
  let pending;
  // DSH Connection restricts exact /api routes to the authenticated owner.
  ctx.effect(() => ctx.connection.fetch.register({
    path: '/api/dsh-deepseek-usage/balance', methods: ['POST'], requestBody: 'buffered',
    async fetch() {
      pending ??= query(ctx.deepseekAuth).finally(() => { pending = undefined; });
      return Response.json(await pending, { headers: { 'Cache-Control': 'no-store' } });
    },
  }), name);
}
