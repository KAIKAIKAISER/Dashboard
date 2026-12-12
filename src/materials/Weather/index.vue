<template>
  <div
    class="wrapper material-weather"
    :style="{
      fontSize: componentSetting.baseFontSize + 'px',
      color: componentSetting.textColor,
      textShadow: componentSetting.textShadow,
      padding: componentSetting.padding + 'px',
      fontFamily: componentSetting.fontFamily,
      ...positionCSS
    }"
  >
    <div class="weather-box">
      <div class="weather-icon-wrapper">
        <img
          :src="weatherIcon"
          :style="{
            filter: `drop-shadow(${componentSetting.iconShadow})`
          }"
          alt="weather icon"
        >
      </div>
      <div class="weather-text-wrapper" :class="{ 'has-humidity': showHumidityRow }">
        <div class="temperature">
          {{ temperature }}°
        </div>
        <div class="city">
          {{ cityName }} | {{ weatherText }}
        </div>
        <div v-if="showHumidityRow" class="humidity">
          {{ $t('湿度') }} {{ humidity }}%
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed, ref, watch, onUnmounted } from 'vue'
import { mapPosition } from '@/plugins/position-selector'
import { getWeatherIconURL, weatherFormatter } from './icon-map'
import defaultIcon from '@/assets/imgs/weather-static-icon/not-available.svg'
import { ElNotification } from 'element-plus';
import { useI18n } from 'vue-i18n'
import request from '@/utils/request'
export default defineComponent({
  name: 'Weather',
  props: {
    componentSetting: {
      type: Object,
      required: true
    }
  },
  setup(props) {
    const positionCSS = computed(() => mapPosition(props.componentSetting.position))
    const cityName = ref('')
    const adcode = ref('')

    const { t } = useI18n()

    const weatherIcon = ref(defaultIcon)
    const temperature = ref('24')
    const weatherText = ref('未知')
    const humidity = ref('')
    const showHumidityRow = computed(() => Boolean(props.componentSetting.showHumidity && humidity.value))

    const AMAP_API_BASE = 'https://restapi.amap.com/v3'
    let requestToken = 0

    const getAmapKey = () => (
      typeof props.componentSetting.amapKey === 'string'
        ? props.componentSetting.amapKey.trim()
        : ''
    )

    const formatCityName = (name: string) => name.replace(/[市城区]/g, '')

    const normalizeHumidity = (value: unknown) => {
      if (typeof value === 'string' || typeof value === 'number') {
        return String(value).trim()
      }
      return ''
    }

    const formatApiErrorDetail = (amapKey: string, err: unknown) => (
      amapKey && err instanceof Error && err.message && err.message !== 'API error'
        ? ` (${err.message})`
        : ''
    )

    const getWeather = async (token = requestToken) => {
      if (!adcode.value) return
      const amapKey = getAmapKey()
      try {
        const url = amapKey
          ? `${AMAP_API_BASE}/weather/weatherInfo?extensions=base&city=${encodeURIComponent(adcode.value)}&key=${encodeURIComponent(amapKey)}`
          : `/tapi/amap/v3/weather/weatherInfo?extensions=base&city=${encodeURIComponent(adcode.value)}`
        const { status, lives, info } = await request({ url })
        if (token !== requestToken) return
        if (status === '1' && Array.isArray(lives) && lives.length > 0) {
          const { weather, temperature: _temperature, humidity: _humidity } = lives[0]
          weatherIcon.value = getWeatherIconURL(weather, props.componentSetting.animationIcon)
          weatherText.value = weatherFormatter(weather)
          temperature.value = _temperature
          humidity.value = normalizeHumidity(_humidity)
        } else {
          throw new Error(info || 'API error')
        }
      } catch (err) {
        if (token !== requestToken) return
        humidity.value = ''
        const detail = formatApiErrorDetail(amapKey, err)
        ElNotification({ title: t('提示'), type: 'error', message: `${t('获取天气失败，请检查配置!')}${detail}` })
      }
    }

    const fetchProxyIpInfo = async () => {
      const { code, data } = await request({ url: '/tapi/ipInfo' })
      if (code === 0 && data && data.city && data.city_id) {
        return {
          city: formatCityName(data.city),
          adcode: String(data.city_id)
        }
      }
      throw new Error('API error')
    }

    watch(() => [
      props.componentSetting.weatherMode,
      props.componentSetting.cityName,
      props.componentSetting.animationIcon,
      props.componentSetting.amapKey
    ], async () => {
      const currentToken = ++requestToken
      const amapKey = getAmapKey()
      let cityResolved = false
      try {
        if (props.componentSetting.weatherMode === 1) {
          if (amapKey) {
            const ipRes = await request({ url: `${AMAP_API_BASE}/ip?key=${encodeURIComponent(amapKey)}` })
            if (currentToken !== requestToken) return
            if (ipRes.status === '0') {
              throw new Error(ipRes.info || 'API error')
            }
            if (
              ipRes.status === '1' &&
              typeof ipRes.adcode === 'string' &&
              ipRes.adcode.trim() &&
              typeof ipRes.city === 'string' &&
              ipRes.city.trim()
            ) {
              cityName.value = formatCityName(ipRes.city)
              adcode.value = ipRes.adcode.trim()
              cityResolved = true
            } else {
              const fallback = await fetchProxyIpInfo()
              if (currentToken !== requestToken) return
              cityName.value = fallback.city
              adcode.value = fallback.adcode
              cityResolved = true
            }
          } else {
            const proxyCity = await fetchProxyIpInfo()
            if (currentToken !== requestToken) return
            cityName.value = proxyCity.city
            adcode.value = proxyCity.adcode
            cityResolved = true
          }
        } else {
          const keyword = typeof props.componentSetting.cityName === 'string'
            ? props.componentSetting.cityName.trim()
            : ''
          if (!keyword) return
          const districtUrl = amapKey
            ? `${AMAP_API_BASE}/config/district?keywords=${encodeURIComponent(keyword)}&subdistrict=0&key=${encodeURIComponent(amapKey)}`
            : `/tapi/amap/v3/config/district?keywords=${encodeURIComponent(keyword)}&subdistrict=0`
          const { status, districts, info } = await request({ url: districtUrl })
          if (currentToken !== requestToken) return
          if (status === '1' && Array.isArray(districts) && districts.length > 0) {
            const cityInfo = districts.find((item: any) => item.level === 'city') || districts[0]
            if (!cityInfo || !cityInfo.adcode || !cityInfo.name) {
              throw new Error('API error')
            }
            cityName.value = formatCityName(cityInfo.name)
            adcode.value = cityInfo.adcode
            cityResolved = true
          } else {
            throw new Error(info || 'API error')
          }
        }
      } catch (err) {
        if (currentToken !== requestToken) return
        const detail = formatApiErrorDetail(amapKey, err)
        ElNotification({ title: t('提示'), type: 'error', message: `${t('无法识别出城市，请重新配置')}${detail}` })
      }
      if (cityResolved && currentToken === requestToken) {
        getWeather(currentToken)
      }
    }, {
      immediate: true
    })

    // 定时刷新
    let timer: number | null
    const refreshTimer = () => {
      const refreshDuration = Math.max((props.componentSetting.duration || 120), 60) * 60 * 1000
      if (timer) {
        window.clearInterval(timer)
        timer = null
      }
      timer = window.setInterval(() => getWeather(requestToken), refreshDuration)
    }
    watch(
      () => props.componentSetting.duration,
      () => refreshTimer(),
      { immediate: true }
    )
    onUnmounted(() => timer && window.clearInterval(timer))

    return {
      positionCSS,
      cityName,
      adcode,
      weatherIcon,
      weatherText,
      temperature,
      humidity,
      showHumidityRow
    }
  }
})
</script>
<style lang="scss" scoped>
.wrapper {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
}
.weather-box {
  display: flex;
  .weather-icon-wrapper {
    display: flex;
    align-items: center;
    img {
      width: 4.4em;
      height: 4.4em;
    }
  }
  .weather-text-wrapper {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 0.4em;
    justify-content: space-around;
    &.has-humidity {
      padding: 0.2em 0.4em;
      .temperature {
        font-size: 2.4em;
        line-height: 1.05;
      }
      .city {
        padding-right: 0;
        line-height: 1.25;
      }
    }
    .temperature {
      font-size: 2.8em;
    }
    .city {
      font-size: 0.8em;
      padding-right: 0.8em;
    }
    .humidity {
      font-size: 0.75em;
      line-height: 1.25;
      opacity: 0.9;
    }
  }
}
</style>
