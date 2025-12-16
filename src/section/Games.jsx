import React from 'react'
import "../section/Games.css";
import { Link, useNavigate } from "react-router-dom";

import gsap from 'gsap';
import { useGSAP } from "@gsap/react";
//plugin that triggers animations when elements appear in the viewport.
import { ScrollTrigger } from "gsap/ScrollTrigger";


gsap.registerPlugin(ScrollTrigger);

function Games() {
   const navigate = useNavigate();

  const handleGameSelect = (id) => {
    localStorage.setItem("selectedGameId", id);
    navigate("/CharacterPanel");
  };

  useGSAP(() => {



    // Select all elements with the class 'card' and loop through each one
// 'card' = current DOM element, 'i' = its index in the list    
    gsap.utils.toArray('.card').forEach((card, i) => {
      gsap.from(card, {
        x: -200,           
        opacity: 0,
        duration: 1,
        delay: i * 0.2,    
        ease: 'power3.out',
        scrollTrigger: {
          trigger: card,
          start: 'top 80%',
          toggleActions: 'play none none none'
        },
      });
    });

   
    gsap.from('.info-section h3', {
      x: -100,
      opacity: 0,
      duration: 1,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: '.info-section h3',
        start: 'top 90%',
      }
    });

    gsap.from('.info-section p', {
      x: -100,
      opacity: 0,
      duration: 1,
      delay: 0.2,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: '.info-section p',
        start: 'top 90%',
      }
    });
  });

  return (
    <div>
      <section id="Games" className="info-section">
        <h3>Unlock the CodeVerse</h3>
        <p>
          CodeCraft transforms coding into an adventure — complete challenges,
          earn rewards, and level up your skills while having fun
        </p>

        <div className="info-cards">
          <div className="card autoDisplay">
            <h1>BaseDefense3D</h1>
           
            <video
              src="/video/game2.mp4"
              autoPlay
              muted
              loop
              playsInline
            ></video>
            <button onClick={() => handleGameSelect(1)}>Start</button>
          </div>

          
          <div className="card autoDisplay">
             <h1>PLATFORM QUIZ</h1>
            <video
              src="/video/game5.mp4"
              autoPlay
              muted
              loop
              playsInline
            ></video>
            <button onClick={() => handleGameSelect(4)}>Start</button>
          </div>

          <div className="card autoDisplay">
            <h1>NEW GAMES COMING SOO</h1>
            <video
              src="/video/game3.mp4"
              autoPlay
              muted
              loop
              playsInline
            ></video>
            
          </div>

          

        </div>
      </section>
    </div>
  );
}

export default Games;
