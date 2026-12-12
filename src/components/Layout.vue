<template>
  <div v-if="windowWidth > 0" class="grid-wrapper" :style="`width: ${windowWidth}px;`">
    <grid-layout
      v-model:layout="list"
      :col-num="12"
      :row-height="rowHeight"
      :margin="[global.gutter, global.gutter]"
      :is-draggable="!isLock"
      :is-resizable="!isLock"
      :use-css-transforms="false"
      @layout-updated="handleLayoutListUpdated"
    >
      <grid-item
        v-for="item in list"
        :id="item.customId || undefined"
        :key="item.i"
        :class="[`grid-item-${item.material}`]"
        :x="item.x"
        :y="item.y"
        :w="item.w"
        :h="item.h"
        :i="item.i"
        :style="{ 'z-index': item.zIndex || 1 }"
        @moved="markDragJustEnded"
        @resized="markDragJustEnded"
      >
        <div
          v-if="!item.refresh"
          v-mouse-menu="{ disabled: () => isLock, params: item, menuList, iconType: 'vnode-icon' }"
          class="item-content"
          :class="[
            !isLock && 'show-outline-1',
            isPureDirectEditSurface(item) && 'direct-edit-surface',
            isTouchDevice && 'is-touch-device'
          ]"
          :tabindex="isPureDirectEditSurface(item) ? 0 : undefined"
          :role="isPureDirectEditSurface(item) ? 'button' : undefined"
          :aria-label="isPureDirectEditSurface(item) ? `${$t('编辑组件')} ${item.material}` : undefined"
          :style="{
            boxShadow: item.boxShadow,
            borderRadius: item.borderRadius + 'px',
            userSelect: item.actionSetting && item.actionSetting.actionType === 1 ? 'none' : 'auto',
            cursor: getContainerCursor(item)
          }"
          @pointerdown="handlePointerDown(item, $event)"
          @pointermove="handlePointerMove($event)"
          @pointercancel="resetPointerState"
          @click="handleComponentClick(item, $event)"
          @keydown.enter.self.prevent.stop="handleContainerKeydown(item)"
          @keydown.space.self.prevent.stop="handleContainerKeydown(item)"
        >
          <div
            class="bg"
            :style="{
              background: item.background,
              borderRadius: item.borderRadius + 'px',
              filter: item.background.includes('url') && item.backgroundFilter,
              backdropFilter: !item.background.includes('url') && item.backdropFilter
            }"
          />
          <component
            :is="item.material"
            :element="item"
            :component-setting="item.componentSetting"
          />
          <button
            v-if="shouldShowQuickEditBtn(item)"
            type="button"
            class="quick-edit-btn"
            :class="{
              'is-unlocked': !isLock,
              'is-editor-offset': item.material === 'Editor' && item.componentSetting?.showTitle !== false
            }"
            :title="$t('组件编辑')"
            :aria-label="`${$t('编辑组件')} ${item.material}`"
            @pointerdown.stop
            @mousedown.stop
            @touchstart.stop
            @keydown.enter.stop
            @keydown.space.stop
            @click.stop="openDirectEdit(item)"
          >
            <Icon name="edit-box" size="15" />
          </button>
        </div>
      </grid-item>
    </grid-layout>
  </div>
  <div class="affix-wrapper">
    <div
      v-for="element in affix"
      :id="element.customId || undefined"
      :key="element.i"
      v-to-control="{
        positionMode: element.affixInfo ? element.affixInfo.mode : 1,
        moveCursor: false,
        disabled: () => isLock,
        arrowOptions: {
          lineColor: '#9a98c3',
          size: 12,
          padding: 8
        }
      }"
      class="affix-item"
      :class="[!isLock && 'show-outline-2', isToControlFinishedInit && 'finished-init']"
      :style="{
        width: `${element.w}px`,
        height: `${element.h}px`,
        zIndex: element.zIndex || 2,
        ...(element.affixInfo ? computedPosition(element.affixInfo) : {})
      }"
      @todragend="handleAffixDragend($event, element)"
      @tocontrolend="handleAffixDragend($event, element)"
      @todraginit="handleToControlInit"
    >
      <div
        v-if="!element.refresh"
        v-mouse-menu="{ disabled: () => isLock, params: element, menuList, iconType: 'vnode-icon' }"
        class="affix-item-content"
        :class="[
          isPureDirectEditSurface(element) && 'direct-edit-surface',
          isTouchDevice && 'is-touch-device'
        ]"
        :tabindex="isPureDirectEditSurface(element) ? 0 : undefined"
        :role="isPureDirectEditSurface(element) ? 'button' : undefined"
        :aria-label="isPureDirectEditSurface(element) ? `${$t('编辑组件')} ${element.material}` : undefined"
        :style="{
          boxShadow: element.boxShadow,
          borderRadius: element.borderRadius + 'px',
          userSelect:
            element.actionSetting && element.actionSetting.actionType === 1 ? 'none' : 'auto',
          cursor: getContainerCursor(element)
        }"
        @pointerdown="handlePointerDown(element, $event)"
        @pointermove="handlePointerMove($event)"
        @pointercancel="resetPointerState"
        @click="handleComponentClick(element, $event)"
        @keydown.enter.self.prevent.stop="handleContainerKeydown(element)"
        @keydown.space.self.prevent.stop="handleContainerKeydown(element)"
      >
        <div
          class="bg"
          :style="{
            background: element.background,
            borderRadius: element.borderRadius + 'px',
            filter: element.background.includes('url') ? element.backgroundFilter : '',
            backdropFilter: !element.background.includes('url') ? element.backdropFilter : ''
          }"
        />
        <component
          :is="element.material"
          :element="element"
          :component-setting="element.componentSetting"
        />
        <button
          v-if="shouldShowQuickEditBtn(element)"
          type="button"
          class="quick-edit-btn"
          :class="{
            'is-unlocked': !isLock,
            'is-editor-offset': element.material === 'Editor' && element.componentSetting?.showTitle !== false
          }"
          :title="$t('组件编辑')"
          :aria-label="`${$t('编辑组件')} ${element.material}`"
          @pointerdown.stop
          @mousedown.stop
          @touchstart.stop
          @keydown.enter.stop
          @keydown.space.stop
          @click.stop="openDirectEdit(element)"
        >
          <Icon name="edit-box" size="15" />
        </button>
      </div>
    </div>
  </div>
  <ActionConfig ref="actionConfig" />
  <ActionPopover
    ref="actionPopover"
    :close-on-click-outside="!(actionSetting?.actionType === 1 && actionSetting?.actionClickType === 1 && actionSetting?.actionClickValue?.direction === 0)"
  >
    <div
      v-if="actionElement && actionSetting && actionSetting?.actionType === 1 && actionSetting?.actionClickType === 1"
      class="action-popover-wrapper"
      :style="{
        borderRadius: actionSetting.actionClickValue.borderRadius + 'px',
        boxShadow: actionSetting.actionClickValue.boxShadow
      }"
    >
      <div
        class="bg"
        :style="{
          background: actionSetting.actionClickValue.background,
          filter: actionSetting.actionClickValue.background.includes('url') ? actionSetting.actionClickValue.backgroundFilter : 'none',
          backdropFilter: !actionSetting.actionClickValue.background.includes('url') ? actionSetting.actionClickValue.backdropFilter : ''
        }"
      />
      <component
        :is="actionSetting.actionClickValue.material"
        :element="actionElement"
        :component-setting="actionSetting.actionClickValue.componentSetting"
        is-action
      />
    </div>
  </ActionPopover>
  <Confirm ref="confirmRef" />
</template>

<script lang="ts">
import {
  defineComponent,
  ref,
  computed,
  defineAsyncComponent,
  nextTick,
  onMounted,
  watchEffect,
  h
} from 'vue'
import { useStore } from '@/store'
import { ToControlDirective } from '@howdyjs/to-control'
import MouseMenuDirective from '@/plugins/mouse-menu'
import useScreenMode from '@/hooks/useScreenMode'
import Loading from '@/components/Tools/Loading.vue'
import Icon from '@/components/Tools/Icon.vue'
import { useI18n } from 'vue-i18n'
import { ElNotification } from 'element-plus'
import { uid } from '@/utils'
import {
  hasCustomClickAction,
  isInteractiveTarget,
  isPureDirectEditSurface,
  shouldShowQuickEditBtn
} from '@/utils/direct-edit'
export default defineComponent({
  name: 'Layout',
  components: {
    ActionConfig: defineAsyncComponent(() => import('@/components/ActionConfig.vue')),
    ActionPopover: defineAsyncComponent(() => import('@/components/Action/ActionPopover.vue')),
    Confirm: defineAsyncComponent(() => import('@/components/Tools/Confirm.vue')),
    Empty: defineAsyncComponent(() => import('@/materials/Empty/index.vue')),
    Clock: defineAsyncComponent(() => import('@/materials/Clock/index.vue')),
    Verse: defineAsyncComponent(() => import('@/materials/Verse/index.vue')),
    Search: defineAsyncComponent(() => import('@/materials/Search/index.vue')),
    Collection: defineAsyncComponent(() => import('@/materials/Collection/index.vue')),
    Iframe: defineAsyncComponent(() => import('@/materials/Iframe/index.vue')),
    Weather: defineAsyncComponent(() => import('@/materials/Weather/index.vue')),
    CountDown: defineAsyncComponent(() => import('@/materials/CountDown/index.vue')),
    JuejinList: defineAsyncComponent(() => import('@/materials/JuejinList/index.vue')),
    WeiboList: defineAsyncComponent(() => import('@/materials/WeiboList/index.vue')),
    GithubTrending: defineAsyncComponent(() => import('@/materials/GithubTrending/index.vue')),
    Day: defineAsyncComponent(() => import('@/materials/Day/index.vue')),
    ZhihuList: defineAsyncComponent(() => import('@/materials/ZhihuList/index.vue')),
    TodoList: defineAsyncComponent({
      loader: () => import('@/materials/TodoList/index.vue'),
      loadingComponent: Loading
    }),
    Editor: defineAsyncComponent({
      loader: () => import('@/materials/Editor/index.vue'),
      loadingComponent: Loading
    }),
    MovieLines: defineAsyncComponent(() => import('@/materials/MovieLines/index.vue')),
    Bookmark: defineAsyncComponent(() => import('@/materials/Bookmark/index.vue')),
    DailyHot: defineAsyncComponent(() => import('@/materials/DailyHot/index.vue')),
  },
  directives: {
    MouseMenu: {
      ...MouseMenuDirective,
      updated: MouseMenuDirective.mounted
    },
    ToControl: ToControlDirective
  },
  emits: ['edit'],
  setup(props, { emit }) {
    const { windowWidth, windowHeight } = useScreenMode()
    const { t } = useI18n()

    const actionConfig = ref()
    const actionPopover = ref()
    const confirmRef = ref()

    const store = useStore()
    const isLock = computed(() => store.isLock)
    const global = computed(() => store.global)

    const list = ref<any[]>([])
    watchEffect(() => {
      list.value = store.list
    })

    const actionElement = computed(() => store.actionElement)
    const actionSetting = computed(() => actionElement.value?.actionSetting)

    const rowHeight = computed(() => {
      const h = windowHeight.value / 27
      return h > 40 ? 40 : h < 20 ? 20 : h
    })

    const menuList = ref([
      {
        label: (params: ComponentOptions) => `# ${params.material}`,
        customClass: 'title'
      },
      {
        label: () => t('组件编辑'),
        fn: (params: ComponentOptions) => {
          emit('edit', params.i)
        },
        icon: h(Icon, { name: 'edit-box', size: 18 })
      },
      {
        label: () => t('交互配置') as string,
        hidden: (params: ComponentOptions) =>
          !['Empty', 'Clock', 'Verse', 'CountDown', 'Weather'].includes(params.material),
        fn: (params: ComponentOptions) => {
          actionConfig.value.open(params)
        },
        icon: h(Icon, { name: 'equalizer', size: 18 })
      },
      {
        label: () => t('刷新组件'),
        fn: async (params: ComponentOptions & { refresh?: boolean }) => {
          params.refresh = true
          await nextTick()
          params.refresh = false
        },
        icon: h(Icon, { name: 'refresh', size: 18 })
      },
      {
        label: () => t('锁定'),
        fn: () => {
          store.updateIsLock(true)
        },
        icon: h(Icon, { name: 'lock', size: 18 })
      },
      {
        line: true
      },
      {
        label: () => t('复制'),
        fn: async (params: ComponentOptions) => {
          try {
            await navigator.clipboard.writeText(JSON.stringify(params, null, 2))
          } catch (e) {
            ElNotification({ title: t('复制异常'), type: 'error', message: t('请检查权限授权')})
            console.error(e)
          }
        },
        icon: h(Icon, { name: 'copy', size: 18 })
      },
      {
        label: () => t('粘贴'),
        fn: async () => {
          try {
            const res = await navigator.clipboard.readText()
            const componentData = JSON.parse(res)
            if (componentData.material && componentData.componentSetting) {
              // Fixed模式的组件粘贴时更改下位置防止重叠看不出来
              if (componentData.position === 2) {
                componentData.affixInfo.x = componentData.affixInfo?.x + 20
                componentData.affixInfo.y = componentData.affixInfo?.y + 20
              }
              store.addComponent({ ...componentData, i: uid() })
            } else {
              throw new Error('Not Howdz component data')
            }
          } catch (e) {
            ElNotification({ title: t('粘贴异常'), type: 'error', message: t('请检查权限授权或复制的数据是否正确')})
            console.error(e)
          }
        },
        icon: h(Icon, { name: 'clipboard', size: 18 })
      },
      {
        line: true
      },
      {
        label: () => t('删除'),
        fn: async (params: ComponentOptions) => {
          try {
            await confirmRef.value.confirm(`❗ ${t('确定删除吗')}?`, { height: 150 })
            store.deleteComponent(params)
          } catch {
            //
          }
        },
        icon: h(Icon, { name: 'delete', size: 18 }),
        customClass: 'delete'
      }
    ])

    const affix = computed(() => store.affix)
    const computedPosition = ({ mode, x, y }: AffixInfo) => {
      const result = {
        top: 'auto',
        left: 'auto',
        bottom: 'auto',
        right: 'auto'
      }
      if ([1, 2].includes(mode)) {
        result.top = y + 'px'
      } else {
        result.bottom = y + 'px'
      }
      if ([1, 3].includes(mode)) {
        result.left = x + 'px'
      } else {
        result.right = x + 'px'
      }
      return result
    }

    const handleAffixDragend = ($event: any, element: ComponentOptions) => {
      markDragJustEnded()
      const mode = element.affixInfo?.mode || 1
      const { left, top, bottom, right, width, height } = $event
      const rectInfo = {
        i: element.i,
        x: [1, 3].includes(mode) ? left : right,
        y: [1, 2].includes(mode) ? top : bottom,
        w: width,
        h: height
      }
      store.editAffixRectInfo(rectInfo)
    }

    const DRAG_THRESHOLD_PX = 6
    const isTouchDevice = computed(() => store.isMobile)
    let lastDragEndAt = 0
    const pointerState = {
      id: '',
      x: 0,
      y: 0,
      downAt: 0,
      pointerType: '',
      moved: false
    }

    const markDragJustEnded = () => {
      lastDragEndAt = Date.now()
      pointerState.moved = true
    }

    const resetPointerState = () => {
      pointerState.id = ''
      pointerState.x = 0
      pointerState.y = 0
      pointerState.downAt = 0
      pointerState.pointerType = ''
      pointerState.moved = false
    }

    const handlePointerDown = (component: ComponentOptions, $event: PointerEvent) => {
      if ($event.button !== 0 && $event.pointerType === 'mouse') return
      pointerState.id = component.i || ''
      pointerState.x = $event.clientX
      pointerState.y = $event.clientY
      pointerState.downAt = Date.now()
      pointerState.pointerType = $event.pointerType || ''
      pointerState.moved = false
    }

    const handlePointerMove = ($event: PointerEvent) => {
      if (!pointerState.id || pointerState.moved) return
      if (Math.hypot($event.clientX - pointerState.x, $event.clientY - pointerState.y) > DRAG_THRESHOLD_PX) {
        pointerState.moved = true
      }
    }

    const openDirectEdit = (component: ComponentOptions) => {
      if (!component.i) return
      emit('edit', component.i)
    }

    const getContainerCursor = (component: ComponentOptions) => {
      if (!isLock.value) {
        return component.position === 2 ? 'move' : 'default'
      }
      if (hasCustomClickAction(component) || isPureDirectEditSurface(component)) {
        return 'pointer'
      }
      return 'default'
    }

    const handleContainerKeydown = (component: ComponentOptions) => {
      if (!isPureDirectEditSurface(component)) return
      openDirectEdit(component)
    }

    const handleComponentClick = (component: ComponentOptions, $event: MouseEvent) => {
      if ($event.button !== 0) return

      const containerEl = $event.currentTarget instanceof HTMLElement ? $event.currentTarget : null
      const isPointerClick = $event.detail > 0
      const wasDragged =
        Date.now() - lastDragEndAt < 250 ||
        pointerState.moved ||
        (isPointerClick &&
          pointerState.id === component.i &&
          Math.hypot($event.clientX - pointerState.x, $event.clientY - pointerState.y) > DRAG_THRESHOLD_PX)
      const wasLongPress =
        !isLock.value &&
        pointerState.pointerType === 'touch' &&
        Date.now() - pointerState.downAt >= 450
      resetPointerState()

      if (wasDragged || wasLongPress) return
      if (document.querySelector('.__menu__wrapper')) return

      const selectedText = window.getSelection?.()?.toString().trim()
      if (selectedText) return

      if (isLock.value && hasCustomClickAction(component)) {
        if (component.actionSetting?.actionClickType === 1) {
          store.updateActionElement(component)
          actionPopover.value.toggle(component, $event.target)
        } else if (component.actionSetting?.actionClickType === 2) {
          const url = component.actionSetting.actionClickValue.url
          window.open(url)
        }
        return
      }

      if (isInteractiveTarget($event.target, containerEl, component, isLock.value)) {
        return
      }

      openDirectEdit(component)
    }

    onMounted(() => {
      try {
        const layoutReady = new CustomEvent('layoutReady')
        window.dispatchEvent(layoutReady)
      } catch {
        //
      }
    })

    const handleLayoutListUpdated = (e: any) => {
      store.updateList(e)
    }

    const isToControlFinishedInit = ref(false)
    const handleToControlInit = () => {
      if (!isToControlFinishedInit.value) isToControlFinishedInit.value = true
    }

    return {
      windowWidth,
      rowHeight,
      list,
      isLock,
      global,
      menuList,
      actionConfig,
      actionPopover,
      actionElement,
      actionSetting,
      confirmRef,
      affix,
      isTouchDevice,
      isToControlFinishedInit,
      computedPosition,
      handleAffixDragend,
      handleComponentClick,
      handleContainerKeydown,
      handlePointerDown,
      handlePointerMove,
      resetPointerState,
      markDragJustEnded,
      openDirectEdit,
      getContainerCursor,
      isPureDirectEditSurface,
      shouldShowQuickEditBtn,
      handleLayoutListUpdated,
      handleToControlInit
    }
  }
})
</script>
<style lang="scss" scoped>
.grid-wrapper {
  zoom: 1;
  &:after {
    content: '';
    clear: both;
    display: table;
    height: 0;
  }
  .item-content {
    width: 100%;
    height: 100%;
    position: relative;
    .bg {
      position: absolute;
      width: 100%;
      height: 100%;
      left: 0;
      top: 0;
      background-size: cover;
    }
  }
}
.flip-list-move {
  transition: transform 0.4s;
}
.affix-wrapper {
  .affix-item {
    position: fixed;
    transition: none !important;
    opacity: 0;
    .affix-item-content {
      width: 100%;
      height: 100%;
      position: relative;
      .bg {
        position: absolute;
        width: 100%;
        height: 100%;
        left: 0;
        top: 0;
        background-size: cover;
      }
    }
    &.finished-init {
      opacity: 1;
    }
  }
}
.action-popover-wrapper {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
  .bg {
    position: absolute;
    width: 100%;
    height: 100%;
    left: 0;
    top: 0;
    background-size: cover;
  }
}
.show-outline-1 {
  outline: 2px dashed $color-primary;
  user-select: none;
}
.show-outline-2 {
  outline: 2px dashed $color-warning;
  user-select: none;
  cursor: move;
}
.item-content > .material-search,
.affix-item-content > .material-search {
  // Leave room for the edit button beside the search action.
  max-width: calc(100% - 40px);
}
.direct-edit-surface:focus-visible {
  outline: 2px solid $color-primary;
  outline-offset: 2px;
}
.quick-edit-btn {
  position: absolute;
  top: 6px;
  right: 6px;
  z-index: 20;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid rgba(255, 255, 255, 0.28);
  border-radius: 50%;
  background: rgba(24, 24, 30, 0.62);
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.18s ease, transform 0.18s ease, background-color 0.18s ease;
  backdrop-filter: blur(4px);
  -webkit-tap-highlight-color: transparent;
  &.is-editor-offset {
    right: 40px;
  }
  &.is-unlocked {
    opacity: 0.88;
  }
  &:hover {
    opacity: 1;
    background: rgba($color-primary, 0.92);
    transform: scale(1.06);
  }
  &:focus-visible {
    opacity: 1;
    outline: 2px solid $color-primary;
    outline-offset: 2px;
    background: rgba($color-primary, 0.92);
  }
}
.item-content:hover > .quick-edit-btn,
.item-content:focus-within > .quick-edit-btn,
.affix-item-content:hover > .quick-edit-btn,
.affix-item-content:focus-within > .quick-edit-btn {
  opacity: 0.9;
}
.is-touch-device > .quick-edit-btn {
  width: 32px;
  height: 32px;
  opacity: 0.85;
}
@media (hover: none), (pointer: coarse) {
  .quick-edit-btn {
    width: 32px;
    height: 32px;
    opacity: 0.85;
  }
}
</style>
<style>
.vue-grid-item > .vue-resizable-handle {
  width: 24px !important;
  height: 24px !important;
  background: url('data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBzdGFuZGFsb25lPSJubyI/PjwhRE9DVFlQRSBzdmcgUFVCTElDICItLy9XM0MvL0RURCBTVkcgMS4xLy9FTiIgImh0dHA6Ly93d3cudzMub3JnL0dyYXBoaWNzL1NWRy8xLjEvRFREL3N2ZzExLmR0ZCI+PHN2ZyB0PSIxNjMxNjA4MTYyMzEwIiBjbGFzcz0iaWNvbiIgdmlld0JveD0iMCAwIDEwMjQgMTAyNCIgdmVyc2lvbj0iMS4xIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHAtaWQ9IjMzNjExIiB4bWxuczp4bGluaz0iaHR0cDovL3d3dy53My5vcmcvMTk5OS94bGluayIgd2lkdGg9IjIwMCIgaGVpZ2h0PSIyMDAiPjxkZWZzPjxzdHlsZSB0eXBlPSJ0ZXh0L2NzcyI+PC9zdHlsZT48L2RlZnM+PHBhdGggZD0iTTI4Ni4xNjUzMzMgNjcwLjE2NTMzM2E0Mi42NjY2NjcgNDIuNjY2NjY3IDAgMSAxLTYwLjMzMDY2Ni02MC4zMzA2NjZsMjU2LTI1NmE0Mi42NjY2NjcgNDIuNjY2NjY3IDAgMCAxIDU5LjAwOC0xLjI4bDI1NiAyMzQuNjY2NjY2YTQyLjY2NjY2NyA0Mi42NjY2NjcgMCAxIDEtNTcuNjg1MzM0IDYyLjg5MDY2N2wtMjI1Ljg3NzMzMy0yMDcuMDYxMzMzLTIyNy4xMTQ2NjcgMjI3LjExNDY2NnoiIGZpbGw9IiM5YTk4YzMiIHAtaWQ9IjMzNjEyIj48L3BhdGg+PC9zdmc+')
    0 0/24px 24px !important;
  padding: 0 !important;
  transform: rotate(135deg) !important;
}
</style>
