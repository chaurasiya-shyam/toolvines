import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const title = searchParams.get('title') || 'ToolVines';
    const val1 = searchParams.get('val1') || '';
    const num1 = searchParams.get('num1') || '';
    const val2 = searchParams.get('val2') || '';
    const num2 = searchParams.get('num2') || '';
    const val3 = searchParams.get('val3') || '';
    const num3 = searchParams.get('num3') || '';

    return new ImageResponse(
      (
        <div
          style={{
            height: '100%',
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            backgroundColor: '#0f172a', // Slate 900
            backgroundImage: 'radial-gradient(circle at 10% 20%, rgba(99, 102, 241, 0.15) 0%, transparent 45%), radial-gradient(circle at 90% 80%, rgba(16, 185, 129, 0.1) 0%, transparent 40%)',
            padding: '60px 80px',
            fontFamily: 'sans-serif',
          }}
        >
          {/* Top Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span
                style={{
                  fontSize: 28,
                  fontWeight: 900,
                  color: '#6366f1', // Indigo 500
                  marginRight: 10,
                }}
              >
                🌿
              </span>
              <span
                style={{
                  fontSize: 32,
                  fontWeight: 800,
                  color: '#ffffff',
                  letterSpacing: '-0.05em',
                }}
              >
                ToolVines
              </span>
            </div>
            <div
              style={{
                fontSize: 16,
                fontWeight: 600,
                color: '#64748b', // Slate 500
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
              }}
            >
              Interactive Results Card
            </div>
          </div>

          {/* Main Content */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              width: '100%',
              marginTop: 40,
            }}
          >
            <div
              style={{
                fontSize: 24,
                fontWeight: 600,
                color: '#94a3b8', // Slate 400
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              {title}
            </div>

            {num1 && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  marginTop: 15,
                }}
              >
                <div style={{ fontSize: 16, color: '#64748b', textTransform: 'uppercase' }}>
                  {val1 || 'Calculated Metric'}
                </div>
                <div
                  style={{
                    fontSize: 64,
                    fontWeight: 900,
                    color: '#6366f1', // Indigo 500
                    marginTop: 5,
                  }}
                >
                  {num1}
                </div>
              </div>
            )}

            {/* Grid for Secondary Stats */}
            <div
              style={{
                display: 'flex',
                width: '100%',
                marginTop: 30,
                borderTop: '1px solid #1e293b', // Slate 800
                paddingTop: 30,
              }}
            >
              {num2 && (
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <div style={{ fontSize: 14, color: '#64748b', textTransform: 'uppercase' }}>
                    {val2}
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: '#f8fafc', marginTop: 5 }}>
                    {num2}
                  </div>
                </div>
              )}

              {num3 && (
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <div style={{ fontSize: 14, color: '#64748b', textTransform: 'uppercase' }}>
                    {val3}
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: '#10b981', marginTop: 5 }}>
                    {num3}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Footer Branding */}
          <div
            style={{
              fontSize: 14,
              color: '#475569', // Slate 600
              width: '100%',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: 40,
            }}
          >
            <span>Private. Fast. Run 100% inside your browser.</span>
            <span style={{ fontWeight: 600, color: '#6366f1' }}>toolvines.com</span>
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
      }
    );
  } catch (e: any) {
    return new Response(`Failed to generate the image: ${e.message}`, {
      status: 500,
    });
  }
}
