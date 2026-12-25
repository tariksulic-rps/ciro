/* Ćiro: the connection between phones.
   Every phone runs the same game from the same seed and sends only choices, so nobody has to be the server.
   Messages go through a free public MQTT relay and are encrypted with a key made from the room code. */
(function (root) {
  const RELAYS = root.CIRO_RELAYS || ['wss://mqtt.eclipseprojects.io:443/mqtt', 'wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
  const LETTERS = 'ABCDEFGHJKLMNPRSTUVZ23456789';          // no letters that look alike; the first one names the relay
  const enc = new TextEncoder(), dec = new TextDecoder();
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  const validCode = s => cleanCode(s).length === 5 && [...cleanCode(s)].every(c => LETTERS.includes(c));
  const relayOf = code => LETTERS.indexOf(code[0]) % RELAYS.length;

  function open(url, ms) {
    return new Promise((ok, no) => {
      const c = mqtt.connect(url, { clientId: 'ciro' + Math.random().toString(36).slice(2, 12), clean: true, keepalive: 25, reconnectPeriod: 1500, connectTimeout: ms, protocolVersion: 4 });
      const t = setTimeout(() => { c.end(true); no(new Error('relay')); }, ms);
      c.once('connect', () => { clearTimeout(t); ok(c); });
      c.on('error', () => {});
    });
  }
  async function newCode() {                              // first relay that answers; the one on the normal web port comes first, strict networks let it through
    for (let k = 0; k < RELAYS.length; k++) {
      const i = k;
      try { const c = await open(RELAYS[i], 6000); c.end(true); const firsts = [...LETTERS].filter((_, j) => j % RELAYS.length === i); return firsts[rnd(firsts.length)] + Array.from({ length: 4 }, () => LETTERS[rnd(LETTERS.length)]).join(''); } catch (e) { /* next one */ }
    }
    throw new Error('relay');
  }
  async function join(code, onMessage, onState) {
    code = cleanCode(code);
    const key = await crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', enc.encode('ciro|kljuc|' + code)), 'AES-GCM', false, ['encrypt', 'decrypt']);
    const topic = 'ciro-igra/v1/' + hex(await crypto.subtle.digest('SHA-256', enc.encode('ciro|soba|' + code))).slice(0, 24);
    const c = await open(RELAYS[relayOf(code)], 12000);
    let chain = Promise.resolve(), closed = false;        // keep messages in the order they came
    c.on('message', (_, data) => { chain = chain.then(async () => { try { const m = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, key, data.slice(12)))); if (!closed) onMessage(m); } catch (e) { if (root.CIRO_DEBUG) console.warn('skipped message', e); } }); });
    c.on('close', () => onState(false));
    c.on('connect', () => onState(true));                 // the client subscribes again by itself
    await new Promise((ok, no) => c.subscribe(topic, { qos: 0 }, e => e ? no(e) : ok()));
    onState(true);
    return {
      code,
      async send(m) { if (closed) return; const iv = crypto.getRandomValues(new Uint8Array(12)), body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(m)))), out = new Uint8Array(12 + body.length); out.set(iv); out.set(body, 12); c.publish(topic, root.Buffer ? root.Buffer.from(out) : out, { qos: 0 }); },
      close() { closed = true; c.end(); },
      get up() { return c.connected; },
    };
  }
  root.CiroNet = { newCode, join, cleanCode, validCode };
})(this);
