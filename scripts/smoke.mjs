import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { matchTemplates } from '../src/templates.js'

const base = {
  id: 1,
  filePath: 'C:/photos/a.jpg',
  fileName: 'a.jpg',
  fileType: 'image',
  fileExt: '.jpg',
  fileSize: 1024,
  width: 1800,
  height: 2400,
  duration: null,
  createdAt: new Date().toISOString(),
  modifiedAt: new Date().toISOString(),
  accountUid: 'default',
  albumKey: 'selfiephoto',
  mediaSource: 'game',
  rating: 2,
  isFavorite: false,
  isMissing: false,
  isCorrupted: false,
  isDeleted: false,
  deleteOrigin: null,
  deletedAt: null,
  thumbnailPath: null,
  tags: ['自拍'],
  notes: '',
  categoryId: null,
  sceneCategory: null,
  sceneTime: '',
  outfit: ''
}

function media(overrides = {}) {
  return { ...base, ...overrides }
}

function topId(item) {
  return matchTemplates(item)[0]?.template.id
}

function todayAt(hour) {
  const date = new Date()
  date.setHours(hour, 0, 0, 0)
  return date.toISOString()
}

// 竖向、早上、自拍 → 晴日留白
assert.equal(
  topId(
    media({
      createdAt: new Date(Date.now() - 3_600_000).toISOString(),
      tags: ['自拍', '日常'],
      albumKey: 'selfiephoto'
    })
  ),
  'daylight'
)

// 夜景、横图、风景照 → 夜色黑卡
assert.equal(
  topId(
    media({
      width: 2560,
      height: 1440,
      albumKey: 'landscapephoto',
      mediaSource: 'game',
      tags: ['夜景', '灯光'],
      createdAt: todayAt(21)
    })
  ),
  'night'
)

// 高清横图 + 杂志照 + 高分 → 杂志横版
assert.equal(
  topId(
    media({
      width: 3200,
      height: 1800,
      albumKey: 'magazinephotos',
      rating: 5,
      tags: []
    })
  ),
  'magazine'
)

// 视频 → 视频封面
assert.equal(topId(media({ fileType: 'video', duration: 12, tags: [] })), 'clip')

// 收藏的方图合影 → 拍立得
assert.equal(
  topId(
    media({
      width: 2000,
      height: 2000,
      albumKey: 'groupphoto',
      isFavorite: true,
      tags: ['纪念', '合影']
    })
  ),
  'polaroid'
)

// 所有分数在 0–99，且 Top1 有可解释原因
for (const item of [
  media(),
  media({ fileType: 'video', duration: 30 }),
  media({ width: null, height: null })
]) {
  const matches = matchTemplates(item)
  assert.equal(matches.length, 8)
  for (const match of matches) {
    assert.ok(match.score >= 0 && match.score <= 99)
  }
  assert.ok(matches[0].reasons.length > 0)
}

// 宿主加载约定冒烟：求值 IIFE，activate 后应注册媒体动作与浮层
const source = readFileSync(new URL('../dist/index.js', import.meta.url), 'utf8')
const MSM_HOST = {
  React: { useEffect: () => {}, useState: () => [null, () => {}] },
  jsxRuntime: { jsx: () => null, jsxs: () => null, Fragment: Symbol('fragment') },
  sdk: { thumbnailUrl: (filePath) => `thumb:${filePath}` }
}
const plugin = new Function('MSM_HOST', `${source}\n;return MSM_PLUGIN;`)(MSM_HOST)
assert.equal(typeof plugin.activate, 'function')

let action = null
let overlay = null
const storage = new Map()
plugin.activate({
  registerMediaAction(next) {
    action = next
  },
  storage: {
    async get(key) {
      return storage.get(key) ?? null
    },
    async set(key, value) {
      storage.set(key, value)
    },
    async remove(key) {
      storage.delete(key)
    }
  },
  ui: {
    openOverlay(descriptor) {
      overlay = descriptor
      return 'overlay:1'
    },
    closeOverlay() {}
  }
})
assert.ok(action && action.id === 'template-match')
assert.deepEqual(action.when.fileTypes, ['image', 'video'])
action.run([media()])
assert.ok(overlay && typeof overlay.component === 'function')
assert.equal(overlay.size, 'lg')

console.log('[smoke] 模板匹配规则与插件装载通过')
