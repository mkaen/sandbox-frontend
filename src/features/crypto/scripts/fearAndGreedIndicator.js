
// Sentiment breakpoints on the 0–100 scale; colours blend linearly between them on the arc.
const GAUGE_COLOR_KEYFRAMES = [
    { fraction: 0, color: '#2874C8' }, // extreme fear
    { fraction: 0.25, color: '#1B7F3B' }, // fear (cooled-down market)
    { fraction: 0.45, color: '#1B7F3B' },
    { fraction: 0.55, color: '#6C757D' }, // neutral
    { fraction: 0.75, color: '#E67E22' }, // greed
    { fraction: 1, color: '#C62828' }, // extreme greed (overheated market)
];

const GAUGE_AXIS_COLOR_STEPS = 80;
const GAUGE_TICK_VALUES = [0, 25, 50, 75, 100];

const GAUGE_MIDPOINT = 50;

function parseHexColor(hex) {
    const normalized = hex.replace('#', '');
    return [
        Number.parseInt(normalized.slice(0, 2), 16),
        Number.parseInt(normalized.slice(2, 4), 16),
        Number.parseInt(normalized.slice(4, 6), 16),
    ];
}

function toHexColor([red, green, blue]) {
    return `#${[red, green, blue]
        .map((channel) => Math.round(channel).toString(16).padStart(2, '0'))
        .join('')}`;
}

function blendHexColors(fromHex, toHex, ratio) {
    const from = parseHexColor(fromHex);
    const to = parseHexColor(toHex);
    return toHexColor(from.map((channel, index) => channel + (to[index] - channel) * ratio));
}

function gaugeColorAt(fraction) {
    const clamped = Math.min(1, Math.max(0, fraction));
    let index = 0;

    while (
        index < GAUGE_COLOR_KEYFRAMES.length - 1 &&
        GAUGE_COLOR_KEYFRAMES[index + 1].fraction < clamped
    ) {
        index += 1;
    }

    const start = GAUGE_COLOR_KEYFRAMES[index];
    const end = GAUGE_COLOR_KEYFRAMES[index + 1];
    const span = end.fraction - start.fraction;
    const segmentRatio = span === 0 ? 0 : (clamped - start.fraction) / span;

    return blendHexColors(start.color, end.color, segmentRatio);
}

function buildGaugeAxisColors(stepCount = GAUGE_AXIS_COLOR_STEPS) {
    return Array.from({ length: stepCount }, (_, index) => {
        const fraction = (index + 1) / stepCount;
        return [fraction, gaugeColorAt(fraction)];
    });
}

// ECharts anchors gauge labels as if they sat inside the arc, so outside it a label grows
// toward the axis and wide labels ("100") end up closer than narrow ones ("0"). A fixed-width
// box keeps the axis-facing edge in the same place; longer text overflows away from the axis.
const AXIS_LABEL_BOX_WIDTH = 18;

function formatAxisLabel(axisValue) {
    return `{tick${axisValue}|${axisValue}}`;
}

function getAxisLabelAlign(tickValue) {
    if (tickValue === GAUGE_MIDPOINT) return 'center';
    if (tickValue < GAUGE_MIDPOINT) return 'right';
    return 'left';
}

function buildAxisLabelRich() {
    const rich = {};

    for (const tickValue of GAUGE_TICK_VALUES) {
        const styleKey = `tick${tickValue}`;

        rich[styleKey] = {
            width: AXIS_LABEL_BOX_WIDTH,
            align: getAxisLabelAlign(tickValue),
            color: gaugeColorAt(tickValue / 100),
        };
    }

    return rich;
}

export function buildFearAndGreedOption({ value, sentimentLabel }) {
    return {
        series: [
            {
                type: 'gauge',
                startAngle: 180,
                endAngle: 0,
                center: ['50%', '75%'],
                radius: '100%',
                min: 0,
                max: 100,
                splitNumber: 4,
                axisLine: {
                    lineStyle: {
                        width: 9,
                        color: buildGaugeAxisColors(),
                    },
                },
                pointer: {
                    icon: 'path://M12.8,0.7l12,40.1H0.7L12.8,0.7z',
                    length: '12%',
                    width: 11,
                    offsetCenter: [0, '-60%'],
                    itemStyle: {
                        color: 'auto',
                    },
                },
                axisTick: {
                    length: 10,
                    lineStyle: {
                        color: 'auto',
                        width: 2,
                    },
                },
                splitLine: {
                    length: 17,
                    lineStyle: {
                        color: 'auto',
                        width: 3,
                    },
                },
                axisLabel: {
                    color: 'inherit',
                    fontSize: 15,
                    distance: -55,
                    formatter: formatAxisLabel,
                    rich: buildAxisLabelRich(),
                },
                title: {
                    color: 'inherit',
                    offsetCenter: [0, '-5%'],
                    fontSize: 18,
                },
                detail: {
                    fontSize: 30,
                    offsetCenter: [0, '-25%'],
                    valueAnimation: true,
                    formatter: (gaugeValue) => String(Math.round(gaugeValue)),
                    color: 'inherit',
                },
                data: [
                    {
                        value,
                        name: sentimentLabel,
                    },
                ],
            },
        ],
    };
}
