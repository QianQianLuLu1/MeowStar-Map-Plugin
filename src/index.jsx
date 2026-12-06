/**
 * 照片模板匹配示例插件（规则版）
 *
 * - 在媒体详情动作里注册「匹配模板」
 * - 用图库元数据（构图/相册/标签/时段/评分等）算 Top 3，并解释命中原因
 * - 预览用真实缩略图套模板边框；选择结果写入插件存储（原型不导出）
 *
 * 规则和模板清单在 src/templates.js，后续可替换为 embedding / ONNX 方案。
 */
import { useEffect, useState } from 'react'
import { matchTemplates } from './templates.js'

const { thumbnailUrl } = MSM_HOST.sdk

const CHOICE_PREFIX = 'choice:'
const muted = { color: 'var(--text-secondary)' }
const faint = { color: 'var(--text-tertiary)' }

function choiceKey(mediaId) {
  return `${CHOICE_PREFIX}${mediaId}`
}

function TemplatePreview({ file, template, height = 190 }) {
  const frame = template.frame
  const radius = Math.max(0, frame.radius - 4)
  return (
    <div
      style={{
        background: frame.background,
        padding: frame.padding,
        borderRadius: frame.radius,
        color: frame.color,
        boxShadow: '0 10px 26px rgba(0, 0, 0, 0.18)'
      }}
    >
      <div
        style={{
          position: 'relative',
          height,
          overflow: 'hidden',
          borderRadius: radius,
          background: 'rgba(0, 0, 0, 0.18)'
        }}
      >
        {file.fileType === 'video' ? (
          <div
            style={{
              display: 'flex',
              height: '100%',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 26,
              opacity: 0.85,
              letterSpacing: 4
            }}
          >
            ▶ ▶ ▶
          </div>
        ) : (
          <img
            src={thumbnailUrl(file.filePath, 'high')}
            alt=""
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        )}
      </div>
      {frame.caption && (
        <div
          style={{
            marginTop: 8,
            fontSize: 10,
            letterSpacing: 2,
            textAlign: 'center',
            opacity: 0.62
          }}
        >
          {frame.caption}
        </div>
      )}
    </div>
  )
}

function MetaChips({ file }) {
  const aspect =
    file.width && file.height
      ? file.width / file.height >= 1.15
        ? '横幅'
        : file.width / file.height <= 0.87
          ? '竖幅'
          : '方图'
      : '尺寸未知'
  const chips = [
    aspect,
    file.width && file.height ? `${file.width}×${file.height}` : null,
    file.rating > 0 ? `${file.rating}★` : null,
    file.isFavorite ? '已收藏' : null,
    file.tags?.length ? `标签 ${file.tags.length}` : null
  ].filter(Boolean)
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
      {chips.map((chip) => (
        <span
          key={chip}
          style={{
            padding: '2px 8px',
            borderRadius: 999,
            fontSize: 11,
            background: 'var(--bg-tertiary)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-secondary)'
          }}
        >
          {chip}
        </span>
      ))}
    </div>
  )
}

function TemplateCard({ file, match, selected, onSelect }) {
  const { template, score, reasons } = match
  return (
    <button
      type="button"
      onClick={onSelect}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        padding: 12,
        borderRadius: 16,
        textAlign: 'left',
        cursor: 'pointer',
        background: selected ? 'var(--accent-soft)' : 'var(--bg-tertiary)',
        border: selected ? '2px solid var(--accent)' : '1px solid var(--border-subtle)'
      }}
    >
      <TemplatePreview file={file} template={template} />
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
        <strong style={{ fontSize: 13, color: 'var(--text-primary)' }}>{template.name}</strong>
        <span style={{ fontSize: 12, color: 'var(--accent-deep)', fontWeight: 600 }}>{score} 分</span>
      </div>
      <div style={{ height: 4, borderRadius: 999, background: 'var(--border-subtle)', overflow: 'hidden' }}>
        <div
          style={{
            width: `${score}%`,
            height: '100%',
            borderRadius: 999,
            background: 'linear-gradient(90deg, var(--accent-light), var(--accent))'
          }}
        />
      </div>
      <div style={{ fontSize: 11, lineHeight: 1.5, ...muted }}>{template.tagline}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {reasons.length === 0 ? (
          <span style={{ fontSize: 11, ...faint }}>主要依据基础构图与媒体类型</span>
        ) : (
          reasons.map((reason) => (
            <span
              key={reason.reason}
              style={{
                fontSize: 11,
                padding: '2px 7px',
                borderRadius: 999,
                background: 'var(--accent-soft)',
                color: 'var(--accent-deep)'
              }}
            >
              {reason.reason}
            </span>
          ))
        )}
      </div>
    </button>
  )
}

function TemplatePicker({ file, matches, ctx }) {
  const top = matches.slice(0, 3)
  const [selectedId, setSelectedId] = useState(top[0]?.template.id ?? null)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    ctx.storage
      .get(choiceKey(file.id))
      .then((saved) => {
        if (cancelled || !saved?.templateId) return
        if (top.some((item) => item.template.id === saved.templateId)) {
          setSelectedId(saved.templateId)
          setStatus('已载入上次选择')
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  const selected = top.find((item) => item.template.id === selectedId) ?? top[0]

  const apply = async () => {
    if (!selected) return
    setBusy(true)
    setStatus('')
    try {
      await ctx.storage.set(choiceKey(file.id), {
        templateId: selected.template.id,
        score: selected.score,
        at: new Date().toISOString()
      })
      setStatus(`已记录「${selected.template.name}」（原型仅保存选择，不导出图片）`)
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
          {file.fileName}
        </div>
        <div style={{ fontSize: 12, ...muted }}>根据元数据为这张照片挑选最合适的模板</div>
        <MetaChips file={file} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
        {top.map((match) => (
          <TemplateCard
            key={match.template.id}
            file={file}
            match={match}
            selected={match.template.id === selectedId}
            onSelect={() => {
              setSelectedId(match.template.id)
              setStatus('')
            }}
          />
        ))}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap'
        }}
      >
        <span style={{ fontSize: 12, ...(status ? muted : faint) }}>
          {status || '规则版匹配仅使用图库元数据，不做像素识别'}
        </span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            onClick={() => ctx.ui.closeOverlay()}
            style={{
              height: 32,
              padding: '0 14px',
              borderRadius: 999,
              fontSize: 12,
              background: 'transparent',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-primary)',
              cursor: 'pointer'
            }}
          >
            关闭
          </button>
          <button
            type="button"
            disabled={busy || !selected}
            onClick={() => void apply()}
            style={{
              height: 32,
              padding: '0 16px',
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 600,
              background: 'var(--accent)',
              color: '#fff',
              border: 'none',
              cursor: busy ? 'default' : 'pointer',
              opacity: busy ? 0.6 : 1
            }}
          >
            {busy ? '保存中…' : '使用此模板'}
          </button>
        </div>
      </div>
    </div>
  )
}

export function activate(ctx) {
  ctx.registerMediaAction({
    id: 'template-match',
    label: '匹配模板',
    order: 30,
    when: { fileTypes: ['image', 'video'], minFiles: 1, maxFiles: 1 },
    run(files) {
      const file = files[0]
      if (!file) return
      const matches = matchTemplates(file)
      ctx.ui.openOverlay({
        title: '自动匹配模板',
        size: 'lg',
        component: () => <TemplatePicker file={file} matches={matches} ctx={ctx} />
      })
    }
  })
}
