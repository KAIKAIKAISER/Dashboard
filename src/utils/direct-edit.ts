export const INTERACTIVE_DENSE_MATERIALS = new Set<string>([
  'Search',
  'Bookmark',
  'Collection',
  'TodoList',
  'Editor',
  'Iframe',
  'JuejinList',
  'WeiboList',
  'GithubTrending',
  'ZhihuList',
  'DailyHot'
])

const NATIVE_INTERACTIVE_SELECTOR = [
  'a',
  'button',
  'input',
  'textarea',
  'select',
  'option',
  'label',
  'iframe',
  '[contenteditable="true"]',
  '[contenteditable=""]',
  '[role="button"]',
  '[role="link"]',
  '[role="textbox"]',
  '[role="checkbox"]',
  '[role="menuitem"]',
  '[role="tab"]',
  '.quick-edit-btn',
  '.vue-resizable-handle',
  '.easy-dialog-main',
  '.easy-dialog-wrapper',
  '.__menu__wrapper'
].join(', ')

export function hasCustomClickAction(component: ComponentOptions): boolean {
  return Boolean(component.actionSetting && component.actionSetting.actionType === 1)
}

export function hasMaterialBodyClickAction(component: ComponentOptions): boolean {
  return (
    (component.material === 'Verse' || component.material === 'MovieLines') &&
    Boolean(component.componentSetting?.clickActionType)
  )
}

/**
 * 交互密集组件，或主体单击已被自定义交互占用的组件，需要提供一步编辑按钮
 */
export function shouldShowQuickEditBtn(component: ComponentOptions): boolean {
  return (
    INTERACTIVE_DENSE_MATERIALS.has(component.material) ||
    hasCustomClickAction(component) ||
    hasMaterialBodyClickAction(component)
  )
}

/**
 * 纯展示区域单击即可直接编辑的组件（容器本身作为键盘可聚焦的直接编辑入口）
 */
export function isPureDirectEditSurface(component: ComponentOptions): boolean {
  return !shouldShowQuickEditBtn(component)
}

/**
 * 判断点击目标是否落在组件原有可交互区域内，避免劫持原有交互
 */
export function isInteractiveTarget(
  target: EventTarget | null,
  containerEl: HTMLElement | null,
  component: ComponentOptions,
  isLock: boolean
): boolean {
  if (!(target instanceof Element)) return false

  const nativeMatch = target.closest(NATIVE_INTERACTIVE_SELECTOR)
  if (nativeMatch && nativeMatch !== containerEl) {
    return true
  }

  const material = component.material
  const clickActionType = component.componentSetting?.clickActionType

  switch (material) {
    case 'Search':
      return isLock && Boolean(target.closest('.search-wrapper-box'))
    case 'Bookmark':
      return isLock && Boolean(target.closest('.bookmark-wrapper .item, .bookmark-popover-wrapper, .batch-operation-wrapper'))
    case 'Collection':
      return Boolean(target.closest('.keys-box'))
    case 'TodoList':
      return Boolean(
        target.closest(
          '.todo-list-card .head .title, .todo-list-card .head .subtitle, .todo-list-card .picker, .todo-list-card .list-item, .todo-list-card .add'
        )
      )
    case 'Editor':
      return Boolean(
        target.closest('.material-editor .menu-btn, .material-editor .milkdown, .material-editor .ProseMirror')
      )
    case 'Verse':
      return Boolean(clickActionType && target.closest('.material-verse span'))
    case 'MovieLines':
      return isLock && Boolean(clickActionType && target.closest('.material-movielines .blockquote'))
    case 'JuejinList':
      return Boolean(clickActionType && target.closest('.material-juejinlist .logo img'))
    case 'WeiboList':
      return Boolean(clickActionType && target.closest('.material-weibolist .logo'))
    case 'ZhihuList':
      return Boolean(clickActionType && target.closest('.material-zhihulist .logo svg'))
    case 'GithubTrending':
      return (
        (isLock && Boolean(target.closest('.material-githubtrending .list-item'))) ||
        Boolean(clickActionType && target.closest('.material-githubtrending .logo'))
      )
    case 'DailyHot':
      return Boolean(target.closest('.material-daily-hot .classify-item'))
    default:
      return false
  }
}
