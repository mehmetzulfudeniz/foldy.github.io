(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const config = window.FOLDY_ANALYTICS_CONFIG.firebase;
  const authUrl = 'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + encodeURIComponent(config.apiKey);
  const collection = 'https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(config.projectId) + '/databases/(default)/documents/foldyJsonFiles';
  let session, expiryTimer, nextPage;
  let listVersion = 0;
  function status(message, error = false) {
    $('status').textContent = message;
    $('status').dataset.error = String(error);
  }
  function closeSession(message) {
    session?.abort.abort();
    session = null;
    clearTimeout(expiryTimer);
    ++listVersion;
    nextPage = '';
    $('workspace').hidden = true;
    $('signin').hidden = false;
    $('password').value = '';
    $('file').value = '';
    $('files').replaceChildren();
    status(message);
  }
  async function api(url, options = {}) {
    const active = session;
    const response = await fetch(url, {...options, signal: active.abort.signal, cache: 'no-store',
      headers: {Authorization: 'Bearer ' + active.token, 'Content-Type': 'application/json'}});
    const result = await response.json();
    if (response.ok) return result;
    if (response.status === 401 && active === session) closeSession('Oturum sona erdi. Yeniden giriş yapın.');
    if (result.error?.status === 'ALREADY_EXISTS') throw Error('Aynı adlı dosya zaten var.');
    if (response.status === 403) throw Error('Bu hesap için dosya erişimi etkin değil.');
    throw Error('Dosya işlemi tamamlanamadı. Yeniden deneyin.');
  }
  $('login-form').onsubmit = async event => {
    event.preventDefault();
    if ($('username').value.trim() !== 'Admin') return status('Kullanıcı adını ve parolayı kontrol edin.', true);
    const button = $('login-form').querySelector('button');
    button.disabled = true;
    try {
      const response = await fetch(authUrl, {method:'POST', cache:'no-store', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({email:'foldy-json-admin@foldy.lumivexsoft.com', password:$('password').value, returnSecureToken:true})});
      if (!response.ok) throw Error(response.status === 429 ? 'Çok sayıda deneme yapıldı. Daha sonra tekrar deneyin.' : 'Giriş başarısız. Hesabı ve parolayı kontrol edin.');
      const auth = await response.json();
      session = {token:auth.idToken, abort:new AbortController()};
      expiryTimer = setTimeout(() => closeSession('Oturum sona erdi. Yeniden giriş yapın.'), Number(auth.expiresIn) * 1000);
      await listFiles(true);
      $('signin').hidden = true;
      $('workspace').hidden = false;
      status('Yönetici oturumu açıldı.');
    } catch (error) { closeSession(''); status(error.message, true); }
    finally { $('password').value = ''; button.disabled = false; }
  };
  async function run(button, task) {
    button.disabled = true;
    const active = session;
    try { await task(); }
    catch (error) { if (active === session) status(error.message, true); }
    finally { button.disabled = false; }
  }
  async function listFiles(reset) {
    const revision = ++listVersion;
    const query = new URLSearchParams({pageSize:'25', 'mask.fieldPaths':'filename'});
    if (!reset && nextPage) query.set('pageToken', nextPage);
    const result = await api(collection + '?' + query);
    if (revision !== listVersion) return;
    const items = document.createDocumentFragment();
    for (const doc of result.documents || []) {
      const name = doc.fields.filename.stringValue;
      const li = document.createElement('li'), label = document.createElement('span'), button = document.createElement('button');
      label.textContent = name;
      button.textContent = 'İndir';
      button.setAttribute('aria-label', name + ' dosyasını indir');
      button.onclick = () => run(button, async () => {
        const full = await api(collection + '/' + encodeURIComponent(name));
        const url = URL.createObjectURL(new Blob([full.fields.content.stringValue], {type:'application/json'}));
        const link = document.createElement('a');
        link.href = url;
        link.download = name;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      });
      li.append(label, button);
      items.append(li);
    }
    if (reset) $('files').replaceChildren();
    $('files').append(items);
    if (!$('files').childElementCount) $('files').textContent = 'Henüz dosya eklenmedi.';
    nextPage = result.nextPageToken || '';
    $('more').hidden = !nextPage;
  }
  $('upload-form').onsubmit = event => {
    event.preventDefault();
    const file = $('file').files[0];
    if (!file) return;
    const name = file.name.normalize('NFC').replace(/\.json$/i, '.json');
    if (!/^[^/\\\u0000-\u001f\u007f]{1,120}\.json$/u.test(name)) return status('Geçerli bir .json adı kullanın (uzantı hariç en fazla 120 karakter).', true);
    if (file.size > 512 * 1024) return status('Dosya 512 KiB sınırını aşıyor.', true);
    const active = session;
    run($('upload-form').querySelector('button'), async () => {
      let content;
      try {
        content = new TextDecoder('utf-8', {fatal:true}).decode(await file.arrayBuffer());
        JSON.parse(content);
      } catch { throw Error('Dosya geçerli UTF-8 JSON içermiyor.'); }
      if (active !== session) return;
      await api(collection + '?documentId=' + encodeURIComponent(name), {method:'POST',
        body:JSON.stringify({fields:{filename:{stringValue:name},content:{stringValue:content}}})});
      $('file').value = '';
      status(name + ' kaydedildi.');
      try { await listFiles(true); } catch { if(active === session) status(name + ' kaydedildi. Listeyi yenileyin.'); }
    });
  };
  $('more').onclick = () => run($('more'), () => listFiles(false));
  $('refresh').onclick = () => run($('refresh'), () => listFiles(true));
  $('logout').onclick = () => closeSession('Çıkış yapıldı.');
})();
