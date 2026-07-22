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

    const origin = req.nextUrl.origin;
    const logoUrl = `${origin}/logo.png`;

    return new ImageResponse(
      (
        <div
          style={{
            height: '100%',
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#070a13', // Deep space dark
            backgroundImage: 'radial-gradient(circle at 10% 20%, rgba(99, 102, 241, 0.15) 0%, transparent 45%), radial-gradient(circle at 90% 80%, rgba(16, 185, 129, 0.1) 0%, transparent 40%)',
            padding: '60px',
            fontFamily: 'sans-serif',
          }}
        >
          {/* Card Container */}
          <div
            style={{
              width: '1080px',
              height: '510px',
              borderRadius: '24px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: '45px 60px',
              position: 'relative',
              backgroundColor: 'rgba(255, 255, 255, 0.02)',
              border: '1.5px solid rgba(255, 255, 255, 0.22)',
              backgroundImage: 'linear-gradient(135deg, #1e1b4b 0%, #311042 50%, #4c1d95 100%)',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)',
            }}
          >
            {/* Holographic Glowing Orbs */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                borderRadius: '24px',
                backgroundImage: 'radial-gradient(circle at 85% 15%, rgba(244, 63, 94, 0.45) 0%, transparent 50%)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                borderRadius: '24px',
                backgroundImage: 'radial-gradient(circle at 15% 85%, rgba(99, 102, 241, 0.5) 0%, transparent 50%)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                borderRadius: '24px',
                backgroundImage: 'radial-gradient(circle at 50% 50%, rgba(16, 185, 129, 0.25) 0%, transparent 45%)',
              }}
            />

            {/* Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '100%',
                zIndex: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logoUrl}
                  width="44"
                  height="44"
                  alt="ToolVines"
                  style={{
                    borderRadius: '12px',
                    marginRight: '15px',
                    border: '1.5px solid rgba(255, 255, 255, 0.2)',
                  }}
                />
                <span
                  style={{
                    fontSize: 34,
                    fontWeight: 900,
                    color: '#ffffff',
                    letterSpacing: '-0.03em',
                  }}
                >
                  ToolVines
                </span>
              </div>
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: 'rgba(255, 255, 255, 0.6)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.15em',
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  padding: '6px 14px',
                  borderRadius: '30px',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                }}
              >
                {title}
              </div>
            </div>

            {/* Golden Microchip Graphic */}
            <div
              style={{
                display: 'flex',
                width: '64px',
                height: '48px',
                borderRadius: '8px',
                backgroundImage: 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)',
                opacity: 0.9,
                position: 'absolute',
                top: '125px',
                left: '60px',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                zIndex: 10,
              }}
            />

            {/* Main Calculated Value (Embossed style) */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                width: '100%',
                marginTop: '135px',
                zIndex: 10,
              }}
            >
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color: 'rgba(255, 255, 255, 0.5)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.12em',
                  marginLeft: '2px',
                }}
              >
                {val1 || 'Total Future Value'}
              </div>
              <div
                style={{
                  fontSize: 64,
                  fontWeight: 800,
                  color: '#ffffff',
                  letterSpacing: '0.04em',
                  marginTop: '4px',
                  textShadow: '0 2px 4px rgba(0,0,0,0.3)',
                }}
              >
                {num1}
              </div>
            </div>

            {/* Card Footer Info */}
            <div
              style={{
                display: 'flex',
                width: '100%',
                justifyContent: 'space-between',
                alignItems: 'flex-end',
                marginTop: '30px',
                zIndex: 10,
              }}
            >
              <div style={{ display: 'flex', gap: '50px' }}>
                {num2 && (
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255, 255, 255, 0.4)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                      {val2}
                    </span>
                    <span style={{ fontSize: 24, fontWeight: 700, color: '#f1f5f9', marginTop: '4px' }}>
                      {num2}
                    </span>
                  </div>
                )}

                {num3 && (
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255, 255, 255, 0.4)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                      {val3}
                    </span>
                    <span style={{ fontSize: 24, fontWeight: 700, color: '#10b981', marginTop: '4px' }}>
                      {num3}
                    </span>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                <span style={{ fontSize: 10, color: 'rgba(255, 255, 255, 0.3)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  Secure Client-side Run
                </span>
                <span style={{ fontSize: 16, fontWeight: 700, color: '#ffffff', marginTop: '4px', opacity: 0.85 }}>
                  toolvines.com
                </span>
              </div>
            </div>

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
