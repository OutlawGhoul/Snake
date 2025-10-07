import { useEffect, useRef, useState } from "react";
import "../styles/Snake.css";

const boardSize = 20;
const initialSnake = [{ x: 10, y: 10 }];
const directions: Record<string, { x: number; y: number }> = {
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    w: { x: 0, y: -1 },
    s: { x: 0, y: 1 },
    a: { x: -1, y: 0 },
    d: { x: 1, y: 0 }
};

const gradientPhases: [string, string][] = [
    ["#8affb3", "#00cc66"], // green
    ["#a8d1ff", "#0055cc"], // blau
    ["#ffc0cb", "#800080"], // pink -> lilac
    ["#fff89e", "#ff8c00"], // yellow -> orange
    ["#b2fff5", "#008080"], // turqouise
    ["#ffffff", "#000000"], // white -> black
]

const rainbowColors = [
    "#ff0000", // red
    "#ff7f00", // orange
    "#ffff00", // yellow
    "#00ff00", // green
    "#0000ff", // blue
    "#4b0082", // indigo
    "#8f00ff" // violet
]

// Spawn Food
function generateFood(snake: typeof initialSnake): { x: number; y: number } {
    let newFood: { x: number; y: number };
    do {
        newFood = {
            x: Math.floor(Math.random() * boardSize),
            y: Math.floor(Math.random() * boardSize)
        };
    } while (snake.some(segment => segment.x === newFood.x && segment.y === newFood.y));
    return newFood;
}

// Color Mixer
function interpolateColor(start: string, end: string, factor: number): string {
    const hexToRgb = (hex: string) => {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)!;
        return {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        };
    };

    const rgbToHex = (r: number, g: number, b: number) => 
        `#${[r, g, b].map(x => x.toString(16).padStart(2, "0")).join("")}`;

    const c1 = hexToRgb(start);
    const c2 = hexToRgb(end);

    const r = Math.round(c1.r + (c2.r - c1.r) * factor);
    const g = Math.round(c1.g + (c2.g - c1.g) * factor);
    const b = Math.round(c1.b + (c2.b - c1.b) * factor);

    return rgbToHex(r, g, b);
}

export default function Snake() {
    const [snake, setSnake] = useState(initialSnake);
    const [food, setFood] = useState(generateFood(initialSnake));
    const [gameOver, setGameOver] = useState(false);
    const [score, setScore] = useState(0);
    const [highscore, setHighscore] = useState(
        parseInt(localStorage.getItem("snake-highscore") || "0", 10)
    );
    const dirRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

    // Handle key presses
    useEffect(() => {
        const handleKey = (e: KeyboardEvent) => {
            const key = e.key.toLowerCase();
            if (key in directions) {
                const nextDir = directions[key];
                // Prevent reverse
                if (nextDir.x !== -dirRef.current.x || nextDir.y !== -dirRef.current.y) {
                    dirRef.current = nextDir;
                }
            }
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, []);

    // Game loop
    useEffect(() => {
        if (gameOver) return;

        const interval = setInterval(() => {
            setSnake(prevSnake => {
                const dir = dirRef.current;
                if (dir.x === 0 && dir.y === 0) return prevSnake;

                const newHead = {
                    x: (prevSnake[0].x + dir.x + boardSize) % boardSize,
                    y: (prevSnake[0].y + dir.y + boardSize) % boardSize
                };

                const collision = prevSnake.some(
                    segment => segment.x === newHead.x && segment.y === newHead.y
                );

                if (collision) {
                    setGameOver(true);

                    // Set Highscore
                    if (score > highscore) {
                        setHighscore(score);
                        localStorage.setItem("snake-highscore", score.toString());
                    }
                    return prevSnake;
                }

                const isEating = newHead.x === food.x && newHead.y === food.y;
                if (isEating) {
                    const growSnake = [newHead, ...prevSnake];
                    const newScore = score + 1;
                    setScore(newScore);
                    setFood(generateFood(growSnake));
                    return growSnake;
                }

                return [newHead, ...prevSnake.slice(0, -1)];
            });
        }, 150);

        return () => clearInterval(interval);
    }, [gameOver, food, score, highscore]);

    // Restart
    const restart = () => {
        const fresh = initialSnake;
        setSnake(fresh);
        setFood(generateFood(fresh));
        dirRef.current = { x: 0, y: 0 };
        setGameOver(false);
        setScore(0);
    };

    return (
        <div className="snake-container">
            <h1 className="snake-title">Snake</h1>
            <div className="snake-layout">
                <div className="scoreboard">
                    <h2>Scoreboard</h2>
                    <p>Score: <strong>{score}</strong></p>
                    <p>Highscore: <strong>{highscore}</strong></p>
                    <p>Level: <strong>{Math.floor(score / 10) + 1}</strong></p>
                    {gameOver && (
                        <button onClick={restart} style={{ marginTop: "16px" }}>Restart</button>
                    )}
                </div>

                <div className="snake-board">
                    {[...Array(boardSize * boardSize)].map((_, i) => {
                        const x = i % boardSize;
                        const y = Math.floor(i / boardSize);
                        const isSnakePart = snake.findIndex(s => s.x === x && s.y === y);
                        const isSnake = isSnakePart !== -1;
                        const isFood = food.x === x && food.y === y;

                        const cellStyle: React.CSSProperties = {};

                        if (isSnake) {
                            if (score > highscore) {
                                const color = rainbowColors[isSnakePart % rainbowColors.length];
                                cellStyle.backgroundColor = color;
                                cellStyle.boxShadow = `0 0 6px ${color}`;
                                cellStyle.animation = "rainbowPulse 0.6s infinite alternate"
                            } else {
                                const phaseIndex = Math.floor(score / 10) % gradientPhases.length;
                                const [startColor, endColor] = gradientPhases[phaseIndex];
                                const t = isSnakePart / (snake.length - 1 || 1);
                                const color = interpolateColor(startColor, endColor, t);
                                cellStyle.backgroundColor = color;
                            }
                        }

                        return (
                            <div
                            key={i}
                            className={`cell ${isFood ? "food" : ""}`}
                            style={cellStyle}
                        ></div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}