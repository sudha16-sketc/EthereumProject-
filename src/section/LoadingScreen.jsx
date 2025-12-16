// components/LoadingScreen.jsx
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate, useLocation } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import "./LoadingScreen.css";

const LoadingScreen = () => {
  const [progress, setProgress] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();

  const { nextGame, gameSession } = location.state || {};
  const nextGameRoute = nextGame || "/";

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);

          // IMPORTANT: Forward gameSession to next game
          navigate(nextGameRoute, {
            state: { gameSession }
          });

          return 100;
        }
        return prev + 2;
      });
    }, 50);

    return () => clearInterval(interval);
  }, [navigate, nextGameRoute, gameSession]);

  useGSAP(() => {
    gsap.from(".apperbtn11", { x: 500, opacity: 1, duration: 2, delay: 0.2 });
    gsap.from(".apperbtn22", { x: -500, opacity: 1, duration: 2, delay: 0.2 });
  });

  return (
    <div className="h-screen bg-gray-900 text-white">
      <div className="load-container relative loading-screen flex items-center justify-center top-32 w-[1200px] left-40 h-[400px] rounded-lg bg-[#111]">
        
        <div className="backbtn-load apperbtn11 rounded bg-yellow-400 font-bold text-black w-24 h-10 left-0 absolute"></div>

        <h1 className="load-text absolute">Loading. . .</h1>

        <div className="entrypage flex flex-col items-center relative">
          <div className="absolute w-64 h-3 bg-gray-800 rounded-full overflow-hidden top-20">
            <motion.div
              className="h-full bg-green-500"
              initial={{ width: "0%" }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.1 }}
            />
          </div>
        </div>

        <div className="nextbtn-load apperbtn22 rounded bg-yellow-400 font-bold right-0 absolute"></div>
      
      </div>
    </div>
  );
};

export default LoadingScreen;
