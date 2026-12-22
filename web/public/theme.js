// Đặt theme trước khi vẽ trang để không nháy trắng (cùng khoá với app Meetly).
// Để thành file riêng vì Content-Security-Policy không cho script viết thẳng trong HTML.
try {
  var stored = localStorage.getItem('meetly-theme')
  var dark = stored ? stored === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
  document.documentElement.classList.toggle('dark', dark)
} catch {}
