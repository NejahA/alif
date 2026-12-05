import 'dart:js_interop';

@JS('__hrefSetFavicon')
external bool _hrefSetFavicon(String iconPath, String pageTitle);

bool setWebOuterLogo(String iconPath, String pageTitle) {
  try {
    return _hrefSetFavicon(iconPath, pageTitle);
  } catch (_) {
    return false;
  }
}
