import React, { useCallback, useEffect, useRef, useState } from 'react';
import DerivAPIBasic from '@deriv/deriv-api/dist/DerivAPIBasic';
import { ChartTitle, SmartChart, setSmartChartsPublicPath } from '@deriv/deriv-charts';
import '@deriv/deriv-charts/dist/smartcharts.css';
import ChartTypesModal, { CHART_TYPES, INTERVALS } from './ChartTypesModal';

// SmartCharts is a webpack bundle that lazy-loads its own chunks (chart
// adapter, language packs, etc.) at runtime. When bundled into our Vite app,
// webpack's automatic publicPath detection is broken because there's no
// matching <script> tag — chunks then resolve relative to the current route
// (e.g. "/charts/foo.smartcharts.js") and 404 against the SPA fallback,
// returning index.html and breaking the chart. Our predev script symlinks the
// chunk files under public/, so they're served from the site root.
setSmartChartsPublicPath('/');
import { getStoredSymbol, setStoredSymbol, subscribeSymbol } from '@/lib/symbolStore';
import { PREFERRED_ORDER } from '@/hooks/useDerivWS';

const ALLOWED_SYMBOLS = new Set<string>(PREFERRED_ORDER);

const VALID_CHART_TYPES = new Set(['line', 'candles', 'hollow', 'ohlc']);
function sanitizeChartType(t: string): string {
    return VALID_CHART_TYPES.has(t) ? t : 'line';
}

const APP_ID = 97574;
const SERVER_URL = 'ws.derivws.com';
const LANGUAGE = 'EN';

function createDerivApi() {
    const socket = new WebSocket(
        `wss://${SERVER_URL}/websockets/v3?app_id=${APP_ID}&l=${LANGUAGE}&brand=deriv`
    );
    return new DerivAPIBasic({ connection: socket });
}

export interface DerivChartProps {
    defaultSymbol?: string;
    defaultChartType?: string;
    defaultGranularity?: number;
    isDarkMode?: boolean;
    height?: string;
    language?: string;
    isMobile?: boolean;
}

const DerivChart: React.FC<DerivChartProps> = ({
    defaultSymbol = 'R_100',
    defaultChartType = 'line',
    defaultGranularity = 0,
    isDarkMode = false,
    height = '500px',
    language = 'en',
    isMobile = false,
}) => {
    const [api, setApi] = useState<any>(null);
    const [symbol, setSymbol] = useState<string>(() => getStoredSymbol() || defaultSymbol);
    const [chartType, setChartType] = useState<string>(() => sanitizeChartType(defaultChartType));
    const [granularity, setGranularity] = useState<number>(defaultGranularity);
    const [typesModalOpen, setTypesModalOpen] = useState(false);

    const activeChartType = CHART_TYPES.find((c) => c.id === chartType) ?? CHART_TYPES[0];
    const activeInterval = INTERVALS.find((i) => i.granularity === granularity) ?? INTERVALS[0];
    const intervalShortLabel = activeInterval.label
        .replace(/ minutes?/i, 'm')
        .replace(/ hours?/i, 'h')
        .replace(/ day/i, 'd')
        .replace(/ tick/i, 'T');
    // Keyed by JSON.stringify(request) so we can reverse-lookup on forget.
    const subscriptionsRef = useRef<Record<string, { unsubscribe?: () => void }>>({});

    const handleSymbolChange = useCallback((s: string) => {
        setSymbol(s);
        setStoredSymbol(s);
    }, []);

    useEffect(() => {
        return subscribeSymbol((s) => {
            setSymbol((prev) => (prev === s ? prev : s));
        });
    }, []);

    useEffect(() => {
        const handler = (event: PromiseRejectionEvent) => {
            const reason = event.reason;
            const text =
                typeof reason === 'string'
                    ? reason
                    : reason && typeof reason.message === 'string'
                        ? reason.message
                        : '';
            if (
                text.includes('FormatException') ||
                text.includes("Unexpected token '<'") ||
                text.includes('<!DOCTYPE')
            ) {
                event.preventDefault();
            }
        };
        window.addEventListener('unhandledrejection', handler);
        return () => window.removeEventListener('unhandledrejection', handler);
    }, []);

    useEffect(() => {
        const derivApi = createDerivApi();

        const keepAlive = setInterval(() => {
            if (derivApi.connection?.readyState === WebSocket.OPEN) {
                derivApi.send({ time: 1 });
            }
        }, 30000);

        const onClose = () => {
            if (derivApi.connection?.readyState > 1) {
                setApi(null);
                const reconnected = createDerivApi();
                setApi(reconnected);
            }
        };

        derivApi.connection?.addEventListener('close', onClose);

        setApi(derivApi);

        return () => {
            clearInterval(keepAlive);
            derivApi.connection?.removeEventListener('close', onClose);
            derivApi.disconnect?.();
        };
    }, []);

    const requestAPI = useCallback(
        async (req: any) => {
            if (!api) return Promise.reject(new Error('API not initialised'));
            const res = await api.send(req);
            if (req && req.active_symbols && res && Array.isArray(res.active_symbols)) {
                const filtered = res.active_symbols.filter((s: any) =>
                    s && typeof s.symbol === 'string' && ALLOWED_SYMBOLS.has(s.symbol)
                );
                const order = new Map(PREFERRED_ORDER.map((s, i) => [s, i]));
                filtered.sort(
                    (a: any, b: any) =>
                        (order.get(a.symbol) ?? 999) - (order.get(b.symbol) ?? 999)
                );
                return { ...res, active_symbols: filtered };
            }
            return res;
        },
        [api]
    );

    const requestSubscribe = useCallback(
        async (req: any, callback: (data: any) => void) => {
            if (!api) return;
            const key = JSON.stringify(req);
            // Tear down any prior subscription with the same key first so we
            // never have two streams writing into the same callback.
            const prior = subscriptionsRef.current[key];
            if (prior) {
                try {
                    prior.unsubscribe?.();
                } catch {}
                delete subscriptionsRef.current[key];
            }
            try {
                const stream = api.subscribe(req);
                const sub = stream.subscribe(
                    (response: any) => callback(response),
                    (error: any) => {
                        if (error?.error?.code === 'MarketIsClosed') callback([]);
                        else callback(error);
                    },
                );
                subscriptionsRef.current[key] = sub;
            } catch (e: any) {
                if (e?.error?.code === 'MarketIsClosed') callback([]);
                else callback(e);
            }
        },
        [api]
    );

    const requestForget = useCallback(
        async (req: any, _callback?: (data: any) => void) => {
            const key = JSON.stringify(req);
            const sub = subscriptionsRef.current[key];
            if (sub) {
                try {
                    sub.unsubscribe?.();
                } catch {}
                delete subscriptionsRef.current[key];
            }
            return Promise.resolve();
        },
        []
    );

    const requestForgetStream = useCallback(
        (subscription_id: string) => {
            if (api && subscription_id) {
                api.forget(subscription_id).catch(() => {});
            }
        },
        [api]
    );

    const settings = {
        assetInformation: false,
        countdown: true,
        isHighestLowestMarkerEnabled: false,
        language,
        position: 'bottom',
        theme: isDarkMode ? 'dark' : 'light',
    };

    if (!api) {
        return (
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    height,
                    color: isDarkMode ? '#fff' : '#333',
                    background: isDarkMode ? '#1a1a2e' : '#f5f5f5',
                    fontFamily: 'sans-serif',
                    fontSize: '14px',
                }}
            >
                Connecting to Deriv...
            </div>
        );
    }

    return (
        <div style={{ width: '100%', height, position: 'relative' }} dir='ltr'>
            <button
                type='button'
                onClick={() => setTypesModalOpen(true)}
                aria-label='Open chart types'
                title='Chart types'
                style={{
                    position: 'absolute',
                    top: 12,
                    left: 12,
                    zIndex: 50,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 12px',
                    borderRadius: 10,
                    background: '#ffffff',
                    border: '1px solid #e6e8ec',
                    boxShadow: '0 4px 14px rgba(15,23,42,0.10)',
                    cursor: 'pointer',
                    fontFamily: 'Inter, "Segoe UI", sans-serif',
                    fontSize: 13,
                    fontWeight: 600,
                    color: '#111827',
                }}
            >
                <span style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
                    {activeChartType.icon}
                    <span
                        style={{
                            position: 'absolute',
                            top: -4,
                            left: -2,
                            fontSize: 9,
                            fontWeight: 800,
                            color: '#667eea',
                            background: '#eef2ff',
                            borderRadius: 4,
                            padding: '0 3px',
                            lineHeight: '12px',
                        }}
                    >
                        {intervalShortLabel}
                    </span>
                </span>
                <span>{activeChartType.label}</span>
                <svg width='12' height='12' viewBox='0 0 12 12' fill='none' style={{ marginLeft: 2 }}>
                    <path d='M3 4.5 L6 7.5 L9 4.5' stroke='#6b7280' strokeWidth='1.6' strokeLinecap='round' strokeLinejoin='round' />
                </svg>
            </button>

            <ChartTypesModal
                open={typesModalOpen}
                chartType={chartType}
                granularity={granularity}
                onChartType={(id) => setChartType(sanitizeChartType(id))}
                onGranularity={(g) => setGranularity(g)}
                onClose={() => setTypesModalOpen(false)}
            />

            <SmartChart
                id='nimaya-chart'
                barriers={[]}
                showLastDigitStats={false}
                chartControlsWidgets={null}
                enabledChartFooter={false}
                chartStatusListener={() => {}}
                toolbarWidget={() => null}
                chartType={sanitizeChartType(chartType)}
                isMobile={isMobile}
                enabledNavigationWidget={!isMobile}
                granularity={granularity}
                requestAPI={requestAPI}
                requestForget={requestForget}
                requestForgetStream={requestForgetStream}
                requestSubscribe={requestSubscribe}
                settings={settings}
                symbol={symbol}
                topWidgets={() => <ChartTitle onChange={handleSymbolChange} />}
                isConnectionOpened={!!api}
                isLive
                leftMargin={80}
            />
        </div>
    );
};

export default DerivChart;
