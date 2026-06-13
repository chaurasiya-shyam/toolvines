import { ImageResponse } from 'next/og'

export const size = {
  width: 1200,
  height: 630,
}

export const contentType = 'image/png'

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          width: '100%',
          height: '100%',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #0f172a 0%, #1d4ed8 55%, #06b6d4 100%)',
          color: 'white',
          fontFamily: 'Arial, sans-serif',
          padding: 64,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 18,
            textAlign: 'center',
            maxWidth: 900,
          }}
        >
          <div style={{ fontSize: 34, letterSpacing: 6, textTransform: 'uppercase', opacity: 0.9 }}>ToolVines</div>
          <div style={{ fontSize: 78, fontWeight: 800, lineHeight: 1.06 }}>Free Browser-Based Tools</div>
          <div style={{ fontSize: 32, opacity: 0.95 }}>Create, Convert, Simplify</div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  )
}
