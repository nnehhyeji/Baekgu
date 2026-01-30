import React from 'react';

const RadarChart = ({ data, size = 300, color = '#6366F1' }) => {
    // 데이터는 { label: string, value: number (0-100) } 형태의 배열이어야 함
    const count = data.length;
    const center = size / 2;
    const radius = (size / 2) - 40; // 여백 확보
    const angleStep = (Math.PI * 2) / count;

    // 좌표 계산 함수
    const getCoordinates = (value, index) => {
        const angle = index * angleStep - Math.PI / 2; // -90도부터 시작 (12시 방향)
        const r = (value / 100) * radius;
        const x = center + r * Math.cos(angle);
        const y = center + r * Math.sin(angle);
        return { x, y };
    };

    // 배경 거미줄 (5단계)
    const renderWeb = () => {
        const levels = [20, 40, 60, 80, 100];
        return levels.map((level, i) => {
            const points = data.map((_, index) => {
                const { x, y } = getCoordinates(level, index);
                return `${x},${y}`;
            }).join(' ');

            return (
                <polygon
                    key={`web-${i}`}
                    points={points}
                    fill="none"
                    stroke="#E5E7EB"
                    strokeWidth="1"
                />
            );
        });
    };

    // 축 선 그리기
    const renderAxes = () => {
        return data.map((_, index) => {
            const { x, y } = getCoordinates(100, index);
            return (
                <line
                    key={`axis-${index}`}
                    x1={center}
                    y1={center}
                    x2={x}
                    y2={y}
                    stroke="#E5E7EB"
                    strokeWidth="1"
                />
            );
        });
    };

    // 데이터 영역 그리기
    const renderDataPolygon = () => {
        const points = data.map((item, index) => {
            const { x, y } = getCoordinates(item.value, index);
            return `${x},${y}`;
        }).join(' ');

        return (
            <polygon
                points={points}
                fill={color}
                fillOpacity="0.2"
                stroke={color}
                strokeWidth="2"
            />
        );
    };

    // 데이터 포인트 그리기
    const renderDataPoints = () => {
        return data.map((item, index) => {
            const { x, y } = getCoordinates(item.value, index);
            return (
                <circle
                    key={`point-${index}`}
                    cx={x}
                    cy={y}
                    r="4"
                    fill={color}
                />
            );
        });
    };

    // 레이블 그리기
    const renderLabels = () => {
        return data.map((item, index) => {
            const { x, y } = getCoordinates(115, index); // 115% 위치에 레이블 표시

            // 텍스트 정렬 조정
            let textAnchor = 'middle';
            if (x < center - 10) textAnchor = 'end';
            if (x > center + 10) textAnchor = 'start';

            // 상하 정렬 조정 (y좌표 기준)
            let dy = '0.35em';
            if (y < center - 10) dy = '0'; // 위쪽
            if (y > center + 10) dy = '0.8em'; // 아래쪽

            return (
                <text
                    key={`label-${index}`}
                    x={x}
                    y={y}
                    dy={dy}
                    textAnchor={textAnchor}
                    className="text-xs font-medium fill-gray-600"
                >
                    {item.label}
                </text>
            );
        });
    };

    return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            {renderWeb()}
            {renderAxes()}
            {renderDataPolygon()}
            {renderDataPoints()}
            {renderLabels()}
        </svg>
    );
};

export default RadarChart;
