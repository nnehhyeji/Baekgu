import React, { useEffect, useRef, useState } from 'react';

const LoginBubbles = () => {
    const containerRef = useRef(null);
    const requestRef = useRef();
    const mouseRef = useRef({ x: -1000, y: -1000 });
    const timeRef = useRef(0);

    const BASE_SIZE = 130;
    const V_OFFSET = BASE_SIZE * 0.866;
    const GROUP_WIDTH = BASE_SIZE * 5; // Approximate width of the group
    const GROUP_HEIGHT = BASE_SIZE * 2.8;

    // Define bubbles with their exact anchor positions based on layout
    // x is relative to the group's start. y is relative height from bottom.
    // Coordinates derived from original Login.jsx absolute positioning
    const initialBubbles = [
        // Middle Row (Higher up)
        { id: 'doc', x: BASE_SIZE * 0.5, y: V_OFFSET, size: BASE_SIZE, color: '#A5E1E9', type: 'solid', content: 'file' },
        { id: 'chat', x: BASE_SIZE * 1.5, y: V_OFFSET, size: BASE_SIZE, color: 'black', type: 'border', borderColor: 'white', content: 'chat' },
        { id: 'github', x: BASE_SIZE * 2.5, y: V_OFFSET, size: BASE_SIZE, color: '#C0A8E6', type: 'solid', content: 'github' },
        { id: 'stack', x: BASE_SIZE * 3.5, y: V_OFFSET, size: BASE_SIZE, color: '#4CA3AB', type: 'solid', content: 'stack' },

        // Bottom Row
        { id: 'git', x: 0, y: 0, size: BASE_SIZE, color: '#FAC871', type: 'solid', content: 'git' },
        { id: 'chart', x: BASE_SIZE, y: 0, size: BASE_SIZE, color: 'black', type: 'border', borderColor: 'white', content: 'chart' },
        { id: 'dog', x: BASE_SIZE * 2, y: 0, size: BASE_SIZE, color: '#F6E2BF', type: 'solid', content: 'dog' },
        { id: 'heart', x: BASE_SIZE * 3, y: 0, size: BASE_SIZE, color: 'black', type: 'border', borderColor: 'white', content: 'heart' },
        { id: 'bot', x: BASE_SIZE * 4, y: 0, size: BASE_SIZE, color: '#F37A27', type: 'solid', content: 'bot' }
    ];

    // Physics State
    const [bubbles, setBubbles] = useState(initialBubbles.map(b => ({
        ...b,
        currentX: 0, // Will be set in animation loop
        currentY: 0,
        vx: 0,
        vy: 0
    })));

    const physicsState = useRef(initialBubbles.map(b => ({
        baseX: b.x,
        baseY: b.y,
        currentX: 0,
        currentY: 0,
        vx: 0,
        vy: 0,
        ...b
    })));

    useEffect(() => {
        const animate = () => {
            if (!containerRef.current) return;
            const rect = containerRef.current.getBoundingClientRect();
            const centerX = rect.width / 2;
            const bottomY = rect.height;

            // Group Layout Offset (centered horizontally)
            // Total width is roughly BASE_SIZE * 5.5, so center offset is half of that?
            // Actually first bubble starts at 0 or 0.5.
            // Let's align exactly as Login.jsx: left: 50%, translate-x-50%
            // So startX should be (centerX - (TotalWidth / 2))
            const totalWidth = BASE_SIZE * 5.0; // The rightmost bubble ('bot') is at BASE_SIZE * 4, width BASE_SIZE -> end is 5.
            // Wait, original container width was BASE_SIZE * 5.5.
            const startX = centerX - (BASE_SIZE * 5.5) / 2;

            timeRef.current += 0.015;

            physicsState.current.forEach((obj, i) => {
                // 1. Calculate Anchor Position (Target)
                // x is relative to startX
                // obj.baseX is the 'left' property from original code
                const anchorX = startX + obj.baseX + (BASE_SIZE / 2); // Center of bubble
                const anchorY = bottomY - obj.baseY - (BASE_SIZE / 2); // Center of bubble

                // Initialize current position if first frame
                if (obj.currentX === 0 && obj.currentY === 0) {
                    obj.currentX = anchorX;
                    obj.currentY = anchorY;
                }

                // 2. Floating Noise (Gentle movement around anchor)
                // Different sine phases for each bubble to look organic
                const floatX = Math.sin(timeRef.current + i * 1.5) * 4;
                const floatY = Math.cos(timeRef.current + i * 2.1) * 4;

                const targetX = anchorX + floatX;
                const targetY = anchorY + floatY;

                // 3. Spring Force (Pull towards anchor+float)
                const k = 0.02; // Spring stiffness (Low for gentle return)
                const ax = (targetX - obj.currentX) * k;
                const ay = (targetY - obj.currentY) * k;

                obj.vx += ax;
                obj.vy += ay;

                // 4. Mouse Repulsion
                const dx = obj.currentX - mouseRef.current.x;
                const dy = obj.currentY - mouseRef.current.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const mouseRadius = 200;

                if (dist < mouseRadius) {
                    const force = (mouseRadius - dist) / mouseRadius;
                    const angle = Math.atan2(dy, dx);
                    const pushStrength = 3.5; // Push strength

                    // Add velocity away from mouse
                    obj.vx += Math.cos(angle) * force * pushStrength;
                    obj.vy += Math.sin(angle) * force * pushStrength;
                }

                // 5. Apply Physics (Velocity + Damping)
                const damping = 0.92; // Friction
                obj.vx *= damping;
                obj.vy *= damping;

                obj.currentX += obj.vx;
                obj.currentY += obj.vy;
            });

            // React state update for rendering
            setBubbles(prev => prev.map((b, i) => ({
                ...b,
                currentX: physicsState.current[i].currentX,
                currentY: physicsState.current[i].currentY
            })));

            requestRef.current = requestAnimationFrame(animate);
        };

        requestRef.current = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(requestRef.current);
    }, []);

    const handleMouseMove = (e) => {
        if (containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            mouseRef.current = {
                x: e.clientX - rect.left,
                y: e.clientY - rect.top
            };
        }
    };

    const handleMouseLeave = () => {
        mouseRef.current = { x: -1000, y: -1000 };
    };

    const renderIcon = (type, size) => {
        const s = size * 0.55;
        const commonStyle = { width: `${s}px`, height: `${s}px` };

        switch (type) {
            case 'file': // FileText
                return (
                    <svg viewBox="0 0 82 82" fill="none" style={commonStyle} xmlns="http://www.w3.org/2000/svg">
                        <path d="M75.1666 0V23.9167L51.2499 0H75.1666ZM75.1666 30.75V71.75C75.1666 77.4285 70.5951 82 64.9166 82H17.0833C11.4048 82 6.83325 77.4285 6.83325 71.75V10.25C6.83325 4.5715 11.4048 0 17.0833 0H44.4166L75.1666 30.75ZM20.4999 34.1667H37.5833V30.75H20.4999V34.1667ZM20.4999 41H37.5833V37.5833H20.4999V41ZM20.4999 47.8333H37.5833V44.4167H20.4999V47.8333ZM37.5833 58.0833H20.4999V61.5H37.5833V58.0833ZM61.4999 51.25H20.4999V54.6667H61.4999V51.25ZM61.4999 30.75H40.9999V47.8333H61.4999V30.75ZM56.3749 37.5833C56.828 37.5833 57.2625 37.4034 57.5829 37.083C57.9033 36.7626 58.0833 36.3281 58.0833 35.875C58.0833 35.4219 57.9033 34.9874 57.5829 34.667C57.2625 34.3466 56.828 34.1667 56.3749 34.1667C55.9218 34.1667 55.4873 34.3466 55.1669 34.667C54.8466 34.9874 54.6666 35.4219 54.6666 35.875C54.6666 36.3281 54.8466 36.7626 55.1669 37.083C55.4873 37.4034 55.9218 37.5833 56.3749 37.5833ZM47.8333 37.5833L44.4166 44.4167H54.6666L47.8333 37.5833Z" fill="black" />
                    </svg>
                );
            case 'git': // Git Branch
                return (
                    <svg viewBox="0 0 106 106" fill="none" style={commonStyle} xmlns="http://www.w3.org/2000/svg">
                        <g clipPath="url(#clip0_826_2311)">
                            <path d="M103.995 48.2753L57.7126 1.99744C55.0449 -0.665813 50.7254 -0.665813 48.0489 1.99744L38.4603 11.6037L50.6503 23.7937C53.4991 22.8441 56.7409 23.4845 58.9934 25.7414C61.2724 28.016 61.8996 31.2976 60.9279 34.1331L72.6674 45.8814C75.5162 44.8965 78.7933 45.5369 81.0591 47.8027C84.2435 50.9827 84.2435 56.1237 81.0591 59.3037C77.8835 62.4793 72.7513 62.4793 69.5758 59.3037C67.1952 56.9143 66.5989 53.3986 67.7914 50.488L56.7983 39.5524V68.3711C57.5757 68.7509 58.3088 69.2677 58.9537 69.9081C62.1027 73.0925 62.1027 78.2247 58.9537 81.3914C55.7781 84.5759 50.6106 84.5759 47.4306 81.3914C44.255 78.2159 44.255 73.0925 47.4306 69.9169C48.2344 69.1219 49.1398 68.5213 50.1027 68.1238V39.0224C49.1442 38.6204 48.23 38.0419 47.4527 37.2513C45.0456 34.8442 44.467 31.3241 45.7037 28.3782L33.7257 16.3428L1.9875 48.0589C-0.6625 50.7309 -0.6625 55.0549 1.9875 57.7269L48.2742 104C50.9418 106.668 55.2613 106.668 57.929 104L103.995 57.9345C106.667 55.2713 106.667 50.9474 103.995 48.2753Z" fill="black" />
                        </g>
                        <defs><clipPath id="clip0_826_2311"><rect width="106" height="106" fill="white" /></clipPath></defs>
                    </svg>
                );
            case 'chat': // Chat
                return (
                    <svg viewBox="0 0 80 81" fill="none" style={commonStyle} xmlns="http://www.w3.org/2000/svg">
                        <path d="M39.9952 0C32.4901 0 24.985 0.2025 17.9803 0.70875C13.5345 1.001 9.34045 2.89996 6.16271 6.05948C2.98498 9.219 1.03513 13.4287 0.668566 17.9212C-0.131977 28.755 -0.232045 39.4875 0.46843 50.3213C0.852025 55.1359 3.02905 59.6233 6.55891 62.8753C10.0888 66.1273 14.7078 67.901 19.4813 67.8375H29.9884V54.675H19.4813C16.3792 54.7763 13.6774 52.5488 13.3772 49.41C12.7768 39.285 12.8768 29.16 13.5773 19.035C13.7774 16.2 15.9789 14.0738 18.7808 13.8713C25.5854 13.365 32.7903 13.1625 39.9952 13.1625C47.2001 13.1625 54.405 13.4662 61.2096 13.77C63.9114 13.9725 66.213 16.0988 66.4131 18.9338C67.2137 29.0588 67.2137 39.1838 66.6133 49.3088C66.213 52.4475 63.6112 54.7763 60.5091 54.675H50.002L29.9884 67.8375V81L50.002 67.8375H60.5091C70.4158 67.9388 78.7215 60.2438 79.522 50.3213C80.2225 39.5887 80.1224 28.755 79.4219 18.0225C79.0554 13.5299 77.1055 9.32025 73.9278 6.16073C70.7501 3.00121 66.556 1.10225 62.1102 0.81C55.0054 0.2025 47.5003 0 39.9952 0ZM23.1838 29.565C21.983 29.565 20.9823 30.5775 20.9823 31.7925V39.69C20.9823 40.8037 21.5827 41.8162 22.5834 42.3225C27.9871 44.955 33.9911 46.3725 39.9952 46.575C45.9993 46.3725 52.0034 44.955 57.407 42.3225C58.4077 41.8162 59.0081 40.8037 59.0081 39.69V31.7925C59.0081 31.4888 58.908 31.2863 58.7079 31.0837C58.6029 30.8059 58.443 30.5527 58.238 30.3395C58.0329 30.1264 57.7871 29.9578 57.5154 29.8441C57.2438 29.7303 56.9521 29.6739 56.6582 29.6781C56.3642 29.6824 56.0742 29.7472 55.8059 29.8688C50.8025 32.0963 45.3989 33.3112 39.8951 33.4125C34.3914 33.3112 28.9878 31.995 23.9844 29.7675C23.7355 29.6411 23.4622 29.5719 23.1838 29.565Z" fill="#ED7D20" />
                    </svg>
                );
            case 'github': // Github
                const gitSize = size * 0.75;
                return (
                    <svg viewBox="0 0 102 102" fill="none" style={{ width: `${gitSize}px`, height: `${gitSize}px` }} xmlns="http://www.w3.org/2000/svg">
                        <path d="M51 1.26221C22.8225 1.26221 0 24.0975 0 52.2622C0 74.7999 14.6115 93.9122 34.8713 100.648C37.4212 101.129 38.3562 99.5519 38.3562 98.1962C38.3562 96.9849 38.3138 93.7762 38.2925 89.5262C24.106 92.6032 21.114 82.6837 21.114 82.6837C18.7935 76.7974 15.4402 75.2249 15.4402 75.2249C10.8205 72.063 15.7972 72.1267 15.7972 72.1267C20.9185 72.4837 23.6087 77.3797 23.6087 77.3797C28.1562 85.1784 35.547 82.9259 38.4625 81.6212C38.9215 78.3232 40.2348 76.0749 41.6925 74.7999C30.3663 73.5249 18.462 69.1389 18.462 49.5975C18.462 44.03 20.4382 39.4825 23.7108 35.9125C23.137 34.6247 21.4158 29.4397 24.157 22.4145C24.157 22.4145 28.4283 21.046 38.182 27.642C42.262 26.5072 46.597 25.9462 50.932 25.9207C55.267 25.9462 59.602 26.5072 63.682 27.642C73.372 21.046 77.6432 22.4145 77.6432 22.4145C80.3845 29.4397 78.6632 34.6247 78.1533 35.9125C81.4045 39.4825 83.3807 44.03 83.3807 49.5975C83.3807 69.1899 71.4595 73.5037 60.112 74.7574C61.897 76.2874 63.5545 79.4154 63.5545 84.1924C63.5545 91.0179 63.4907 96.5004 63.4907 98.1579C63.4907 99.4967 64.3832 101.09 66.997 100.58C87.4013 93.8909 102 74.7659 102 52.2622C102 24.0975 79.1647 1.26221 51 1.26221Z" fill="black" />
                    </svg>
                );
            case 'stack': // Layers
                return (
                    <svg viewBox="0 0 83 83" fill="none" style={commonStyle} xmlns="http://www.w3.org/2000/svg">
                        <g clipPath="url(#clip0_826_2313)">
                            <path d="M43.2741 3.7937C41.0435 3.7937 39.01 4.96953 34.9499 7.31083L12.7094 20.1274C8.8797 22.291 5.68825 25.4262 3.45688 29.2168C1.22551 33.0074 0.0331371 37.3193 0 41.7178L0 42.534C0.0333833 46.9267 1.22302 51.2333 3.44923 55.0203C5.67544 58.8074 8.85971 61.9414 12.6817 64.107L26.5946 72.1407C34.7355 76.8441 38.806 79.2027 43.2776 79.2027C47.7458 79.2061 51.8197 76.8579 59.964 72.1546L74.6654 63.6713C78.7359 61.3196 80.7659 60.1438 81.883 58.2106C83 56.2739 83.0035 53.9222 83 49.2189V40.1235C83.0007 39.4925 82.8354 38.8724 82.5207 38.3255C82.2059 37.7785 81.7528 37.324 81.2069 37.0076C80.6609 36.6912 80.0414 36.524 79.4103 36.5227C78.7793 36.5215 78.1591 36.6863 77.6119 37.0006L47.4276 54.3753C45.3975 55.5407 44.3843 56.1287 43.2741 56.1287C42.1571 56.1287 41.1438 55.5477 39.1103 54.3787L18.6923 42.6446C17.6652 42.0532 17.1499 41.7593 16.7383 41.7074C16.2838 41.6492 15.8228 41.7423 15.4264 41.9723C15.0301 42.2023 14.7206 42.5565 14.5458 42.9801C14.3901 43.364 14.3901 43.9553 14.397 45.1415C14.404 46.013 14.397 46.4488 14.4835 46.8499C14.6668 47.7457 15.1371 48.5549 15.8219 49.1567C16.1297 49.4229 16.5066 49.6408 17.2605 50.0766L39.0999 62.6995C41.1369 63.8753 42.1571 64.4632 43.2741 64.4632C44.3946 64.4632 45.4079 63.8753 47.4449 62.7029L74.2124 47.2477C74.911 46.8465 75.2568 46.6528 75.5162 46.7981C75.7755 46.9502 75.7755 47.3514 75.7755 48.1537V52.2795C75.7755 53.4554 75.779 54.0433 75.4989 54.524C75.2222 55.0082 74.7138 55.2987 73.6936 55.8866L51.6225 68.6305C47.5486 70.9822 45.5117 72.158 43.2776 72.158C41.0435 72.158 39.0031 70.9822 34.9361 68.6236L14.2898 56.6855L14.1411 56.599C12.0148 55.3537 10.249 53.5766 9.01753 51.4422C7.78603 49.3079 7.13114 46.8898 7.11725 44.4257V40.4624C7.11725 37.6923 8.59396 35.1331 10.9906 33.7394C12.0319 33.1363 13.2139 32.8184 14.4173 32.8178C15.6207 32.8171 16.803 33.1339 17.845 33.736L34.9499 43.6199C39.01 45.9681 41.0435 47.1439 43.2741 47.1474C45.5047 47.1474 47.5383 45.9715 51.6087 43.6302L77.484 28.7387C78.0586 28.4078 78.5359 27.9314 78.8678 27.3573C79.1997 26.7833 79.3745 26.1319 79.3745 25.4688C79.3745 24.8057 79.1997 24.1543 78.8678 23.5803C78.5359 23.0062 78.0586 22.5298 77.484 22.199L51.5983 7.29699C47.5348 4.96262 45.5048 3.7937 43.2776 3.7937H43.2741Z" fill="#F9CA78" />
                        </g>
                        <defs><clipPath id="clip0_826_2313"><rect width="83" height="83" fill="white" /></clipPath></defs>
                    </svg>
                );
            case 'chart': // Chart
                return (
                    <svg viewBox="0 0 71 78" fill="none" style={commonStyle} xmlns="http://www.w3.org/2000/svg">
                        <path d="M70.46 9.74426V68.24C70.488 73.5938 66.171 77.9566 60.8173 77.9848C60.4179 77.987 60.0188 77.9644 59.6222 77.9172C54.6562 77.1827 51.0172 72.8609 51.1381 67.8422V10.1414C51.0182 5.11756 54.6663 0.793756 59.6391 0.0664063C64.9565 -0.555969 69.772 3.25011 70.3944 8.56776C70.4399 8.95808 70.462 9.35133 70.46 9.74426ZM9.66095 58.6782C4.32543 58.6782 0 63.004 0 68.3392C0 73.6747 4.32543 78.0001 9.66095 78.0001C14.9965 78.0001 19.3219 73.6747 19.3219 68.3392C19.3219 63.0036 14.9962 58.6782 9.66095 58.6782ZM35.2476 29.3964C35.192 29.3964 35.1364 29.3964 35.0808 29.3973C29.72 29.6911 25.5606 34.1878 25.6851 39.5555V65.5055C25.6851 72.5482 28.784 76.8236 33.3242 77.7352C38.5626 78.7967 43.6696 75.4108 44.7311 70.1725C44.8611 69.5309 44.9261 68.878 44.9238 68.2231V39.108C44.9335 33.754 40.6013 29.4061 35.2476 29.3964Z" fill="#FDC072" />
                    </svg>
                );
            case 'dog': // Baekgu (Image)
                return (
                    <div style={{
                        width: '61%',
                        height: '73%',
                        backgroundImage: `url(/baekgu.png)`,
                        filter: 'brightness(0)',
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        backgroundRepeat: 'no-repeat'
                    }} />
                );
            case 'heart': // Heart
                return (
                    <svg viewBox="0 0 87 77" fill="none" style={commonStyle} xmlns="http://www.w3.org/2000/svg">
                        <path d="M63.8906 0C55.4806 0 48.1074 4.41079 43.5 11.1095C38.8926 4.41079 31.5194 0 23.1094 0C11.3426 0 0 10.0975 0 24.7488C0 40.423 11.1215 53.5197 21.1265 62.246C27.411 67.679 34.2331 72.4413 41.4845 76.4573L41.586 76.5196L41.615 76.5306L41.6114 76.5416C42.2023 76.8533 42.8511 77.0036 43.5 76.9999C44.1489 77.0036 44.7977 76.8496 45.3886 76.5416L45.385 76.5306L45.414 76.5196L45.5155 76.4573C52.7669 72.4413 59.589 67.679 65.8735 62.246C75.8785 53.5197 87 40.423 87 24.7488C87 10.0975 75.6574 0 63.8906 0ZM60.5592 56.0056C55.2645 60.5881 49.5567 64.6586 43.5109 68.1637L43.4964 68.1564L43.4819 68.1637C37.4382 64.6552 31.7307 60.5849 26.4335 56.0056C16.7294 47.547 8.13812 36.5806 8.13812 24.7561C8.13812 14.6586 15.8267 8.25693 23.0912 8.25693C30.5588 8.25693 37.2795 13.6797 39.5632 21.7643C40.0816 23.5792 41.7238 24.6865 43.5 24.6828C45.2762 24.6865 46.9184 23.5755 47.4331 21.7643C49.7169 13.6797 56.4376 8.25693 63.9051 8.25693C71.1696 8.25693 78.8582 14.6586 78.8582 24.7561C78.8582 36.5806 70.267 47.547 60.5592 56.0056Z" fill="#C2B0E0" />
                    </svg>
                );
            case 'bot': // Bot Face
                return (
                    <svg viewBox="0 0 24 24" fill="black" style={{ ...commonStyle, width: `${size * 0.7}px`, height: `${size * 0.7}px` }} xmlns="http://www.w3.org/2000/svg">
                        <path d="M23.922 16.997C23.061 18.492 18.063 22.02 12 22.02 5.937 22.02.939 18.492.078 16.997A.641.641 0 0 1 0 16.741v-2.869a.883.883 0 0 1 .053-.22c.372-.935 1.347-2.292 2.605-2.656.167-.429.414-1.055.644-1.517a10.098 10.098 0 0 1-.052-1.086c0-1.331.282-2.499 1.132-3.368.397-.406.89-.717 1.474-.952C7.255 2.937 9.248 1.98 11.978 1.98c2.731 0 4.767.957 6.166 2.093.584.235 1.077.546 1.474.952.85.869 1.132 2.037 1.132 3.368 0 .368-.014.733-.052 1.086.23.462.477 1.088.644 1.517 1.258.364 2.233 1.721 2.605 2.656a.841.841 0 0 1 .053.22v2.869a.641.641 0 0 1-.078.256Zm-11.75-5.992h-.344a4.359 4.359 0 0 1-.355.508c-.77.947-1.918 1.492-3.508 1.492-1.725 0-2.989-.359-3.782-1.259a2.137 2.137 0 0 1-.085-.104L4 11.746v6.585c1.435.779 4.514 2.179 8 2.179 3.486 0 6.565-1.4 8-2.179v-6.585l-.098-.104s-.033.045-.085.104c-.793.9-2.057 1.259-3.782 1.259-1.59 0-2.738-.545-3.508-1.492a4.359 4.359 0 0 1-.355-.508Zm2.328 3.25c.549 0 1 .451 1 1v2c0 .549-.451 1-1 1-.549 0-1-.451-1-1v-2c0-.549.451-1 1-1Zm-5 0c.549 0 1 .451 1 1v2c0 .549-.451 1-1 1-.549 0-1-.451-1-1v-2c0-.549.451-1 1-1Zm3.313-6.185c.136 1.057.403 1.913.878 2.497.442.544 1.134.938 2.344.938 1.573 0 2.292-.337 2.657-.751.384-.435.558-1.15.558-2.361 0-1.14-.243-1.847-.705-2.319-.477-.488-1.319-.862-2.824-1.025-1.487-.161-2.192.138-2.533.529-.269.307-.437.808-.438 1.578v.021c0 .265.021.562.063.893Zm-1.626 0c.042-.331.063-.628.063-.894v-.02c-.001-.77-.169-1.271-.438-1.578-.341-.391-1.046-.69-2.533-.529-1.505.163-2.347.537-2.824 1.025-.462.472-.705 1.179-.705 2.319 0 1.211.175 1.926.558 2.361.365.414 1.084.751 2.657.751 1.21 0 1.902-.394 2.344-.938.475-.584.742-1.44.878-2.497Z" />
                    </svg>
                );
            default:
                return null;
        }
    };

    return (
        <div
            ref={containerRef}
            className="absolute inset-0 overflow-hidden"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
        >
            {bubbles.map(bubble => (
                <div
                    key={bubble.id}
                    className={`absolute flex items-center justify-center rounded-full transition-transform ease-out will-change-transform ${bubble.type === 'border' ? 'border-[3px] box-border' : ''
                        }`}
                    style={{
                        left: 0,
                        top: 0,
                        // translate relative to container corner (0,0)
                        transform: `translate(${bubble.currentX}px, ${bubble.currentY}px) translate(-50%, -50%)`,
                        width: `${bubble.size}px`,
                        height: `${bubble.size}px`,
                        backgroundColor: bubble.type === 'solid' ? bubble.color : 'transparent',
                        borderColor: bubble.type === 'border' ? bubble.borderColor : 'transparent',
                    }}
                >
                    {renderIcon(bubble.content, bubble.size)}
                </div>
            ))}
        </div>
    );
};

export default LoginBubbles;
