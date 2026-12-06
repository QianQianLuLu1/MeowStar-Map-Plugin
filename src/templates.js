/**
 * 规则版模板匹配：只依赖图库元数据，不做像素推理。
 * 每套模板声明构图 / 相册 / 标签 / 时段 / 评分等偏好，
 * matchTemplates 给出 0–99 的匹配分与命中原因，便于 UI 解释排名。
 */

const ASPECT_LABEL = {
  portrait: '竖幅',
  landscape: '横幅',
  square: '方图'
}

const ALBUM_LABEL = {
  selfiephoto: '自拍',
  profilephoto: '个人照',
  posephoto: '姿势照',
  landscapephoto: '风景照',
  magazinephotos: '杂志照',
  photostudio: '摄影棚',
  groupphoto: '合影',
  diaryphoto: '日记照',
  storyphoto: '故事照',
  screenshot: '游戏截图',
  nikkiphotos_highquality: '高质量照片',
  activityphoto: '活动照',
  festivalphoto: '节日照',
  adventurephoto: '冒险照'
}

export const TEMPLATES = [
  {
    id: 'daylight',
    name: '晴日留白',
    tagline: '奶油底色 + 大留白，适合明亮、竖幅的日常与穿搭',
    frame: { background: '#f7f3ec', padding: 20, radius: 16, color: '#4a463f' },
    rules: {
      aspects: ['portrait', 'square'],
      albums: ['selfiephoto', 'profilephoto', 'posephoto', 'nikkiphotos_highquality'],
      tags: ['白天', '自拍', '穿搭', '日常', '阳光', 'day', 'selfie', 'outfit'],
      hours: [7, 16],
      minWidth: 1200
    }
  },
  {
    id: 'golden',
    name: '暮色金边',
    tagline: '暖金细边，适合黄昏与逆光场景',
    frame: { background: '#2a1e15', padding: 12, radius: 8, color: '#e6c894', caption: 'GOLDEN HOUR' },
    rules: {
      aspects: ['portrait', 'landscape'],
      albums: ['landscapephoto', 'activityphoto', 'festivalphoto'],
      tags: ['黄昏', '日落', '金色', '夕阳', '逆光', 'sunset', 'golden'],
      hours: [16, 20]
    }
  },
  {
    id: 'night',
    name: '夜色黑卡',
    tagline: '深色卡纸收边，适合夜景、灯光与暗调照片',
    frame: { background: '#0b0d12', padding: 14, radius: 14, color: '#eef1f7', caption: 'NIGHT' },
    rules: {
      aspects: ['landscape', 'portrait'],
      albums: ['screenshot', 'adventurephoto'],
      tags: ['夜景', '夜', '灯光', '月亮', '霓虹', 'night', 'neon'],
      hours: [20, 6]
    }
  },
  {
    id: 'magazine',
    name: '杂志横版',
    tagline: '白色宽边 + 横向构图，适合高清横幅与杂志照',
    frame: { background: '#ffffff', padding: 26, radius: 2, color: '#151515', caption: 'MEOW MAGAZINE' },
    rules: {
      aspects: ['landscape'],
      albums: ['magazinephotos', 'photostudio', 'highquality'],
      minRating: 3,
      minWidth: 2000
    }
  },
  {
    id: 'polaroid',
    name: '拍立得',
    tagline: '偏白卡纸与手写边距，适合合影、纪念与收藏',
    frame: { background: '#fffdf8', padding: 14, radius: 6, color: '#3b3b3b', caption: 'MEMORY' },
    rules: {
      aspects: ['square', 'portrait'],
      albums: ['groupphoto', 'diaryphoto', 'storyphoto'],
      tags: ['纪念', '合影', '故事', '日记', 'memory', 'group', 'diary'],
      favorite: true
    }
  },
  {
    id: 'original',
    name: '游戏原画',
    tagline: '暗色窄边突出画面，适合游戏截图与高清原片',
    frame: { background: '#0f1418', padding: 8, radius: 6, color: '#9fd4ff' },
    rules: {
      aspects: ['landscape', 'portrait'],
      albums: ['screenshot', 'nikkiphotos_highquality', 'nikkiphotos_lowquality', 'photostudio'],
      mediaSources: ['game'],
      minWidth: 1600
    }
  },
  {
    id: 'memo',
    name: '手帐便签',
    tagline: '暖纸色便签边，适合旧照片与回忆向内容',
    frame: { background: '#fbf3df', padding: 18, radius: 4, color: '#6b5a3e', caption: 'MEMO' },
    rules: {
      tags: ['回忆', '纪念', '故事', 'memory', 'diary'],
      minAgeDays: 90
    }
  },
  {
    id: 'clip',
    name: '视频封面',
    tagline: '深色圆角与播放标识，适合短视频素材',
    frame: { background: '#141414', padding: 10, radius: 10, color: '#f5f5f5', caption: 'CLIP' },
    rules: {
      video: true
    }
  }
]

export function aspectOf(media) {
  const width = media?.width ?? 0
  const height = media?.height ?? 0
  if (!width || !height) return 'unknown'
  const ratio = width / height
  if (ratio >= 1.15) return 'landscape'
  if (ratio <= 0.87) return 'portrait'
  return 'square'
}

function hourOf(media) {
  const time = Date.parse(media?.createdAt ?? '')
  return Number.isNaN(time) ? null : new Date(time).getHours()
}

function ageDaysOf(media) {
  const time = Date.parse(media?.createdAt ?? '')
  if (Number.isNaN(time)) return null
  return Math.max(0, Math.floor((Date.now() - time) / 86_400_000))
}

function inHourRange(hour, range) {
  if (hour === null) return false
  const [start, end] = range
  return start <= end ? hour >= start && hour <= end : hour >= start || hour <= end
}

function labelOfAlbum(key) {
  return ALBUM_LABEL[key] ?? key
}

function scoreTemplate(template, media, features) {
  const { aspect, hour, ageDays, tags, video } = features
  const rules = template.rules
  let points = 0
  const reasons = []
  const add = (delta, reason) => {
    points += delta
    if (reason) reasons.push({ delta, reason })
  }

  if (rules.video === true) {
    if (video) add(32, '视频素材')
    else add(-60)
  } else if (video) {
    add(-45)
  }

  if (rules.aspects?.length && aspect !== 'unknown') {
    if (rules.aspects.includes(aspect)) add(24, `构图匹配（${ASPECT_LABEL[aspect]}）`)
    else add(-16)
  }

  if (rules.albums?.length) {
    const hit = rules.albums.find((key) => key === media.albumKey)
    if (hit) add(20, `相册匹配「${labelOfAlbum(hit)}」`)
  }

  if (rules.mediaSources?.length && rules.mediaSources.includes(media.mediaSource)) {
    add(14, '来源匹配')
  }

  if (rules.tags?.length && tags.length > 0) {
    const hits = tags.filter((tag) => rules.tags.some((keyword) => tag.includes(keyword)))
    if (hits.length > 0) add(Math.min(24, hits.length * 12), `标签命中：${hits.slice(0, 2).join('、')}`)
  }

  if (rules.hours && inHourRange(hour, rules.hours)) {
    add(14, `时段 ${rules.hours[0]}:00–${rules.hours[1]}:00`)
  }

  if (typeof rules.minRating === 'number') {
    if ((media.rating ?? 0) >= rules.minRating) {
      add(10 + (media.rating ?? 0) * 2, `评分 ${media.rating}★`)
    } else {
      add(-8)
    }
  }

  if (rules.favorite && media.isFavorite) add(10, '已收藏')

  if (typeof rules.minWidth === 'number') {
    if ((media.width ?? 0) >= rules.minWidth) add(10, `高分辨率 ${media.width}px`)
    else add(-6)
  }

  if (typeof rules.minAgeDays === 'number' && ageDays !== null) {
    if (ageDays >= rules.minAgeDays) add(12, `旧照片（${Math.floor(ageDays / 30)} 个月前）`)
    else add(-4)
  }

  const score = Math.min(99, Math.max(5, Math.round(32 + points)))
  return {
    template,
    score,
    reasons: reasons.sort((a, b) => b.delta - a.delta).slice(0, 4)
  }
}

/** 对一张图库记录打分，返回按分数从高到低排序的模板匹配结果 */
export function matchTemplates(media, templates = TEMPLATES) {
  const features = {
    aspect: aspectOf(media),
    hour: hourOf(media),
    ageDays: ageDaysOf(media),
    tags: (media?.tags ?? []).map((tag) => String(tag).toLowerCase()),
    video: media?.fileType === 'video'
  }
  return templates
    .map((template) => scoreTemplate(template, media, features))
    .sort((a, b) => b.score - a.score || a.template.id.localeCompare(b.template.id))
}
