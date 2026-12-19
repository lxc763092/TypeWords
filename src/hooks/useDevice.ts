/**
 * 设备类型检测
 * 用于适配 Android 手机/平板、电视大屏与桌面端
 */
const ua = navigator.userAgent

const isAndroidTV =
  /Android TV|SmartTV|Smart TV|Tizen|WebOS|TV|googletv|Kodi|Nvidia Shield|SHIELD|LeEco|Hisense|TCL|Skyworth|Konka|Changhong/i.test(ua)
const isAndroid = /Android/i.test(ua) && !isAndroidTV
const isIOS = /iPhone|iPad|iPod/i.test(ua)
const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(ua)
const isTablet = /iPad|Tablet|TabletPC/i.test(ua) || (isAndroid && window.innerWidth > 768)
const isTV = isAndroidTV || /TV|Tizen|WebOS|googletv/i.test(ua)

export default function useDevice() {
  return {
    ua,
    isAndroid,
    isIOS,
    isMobile,
    isTablet,
    isTV,
    isAndroidTV,
    isDesktop: !isMobile && !isTV,
  }
}

export { isAndroid, isIOS, isMobile, isTablet, isTV, isAndroidTV }
