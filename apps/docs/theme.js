// Apply the saved theme before the first paint (ThemeSelect, key ck-theme).
// An external file, so the site's Content-Security-Policy can keep script-src 'self'.
try{var t=localStorage.getItem("ck-theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}
