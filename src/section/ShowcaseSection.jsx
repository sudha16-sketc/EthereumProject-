import React, { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger);
export const ShowcaseSection = () => {
  const sectionRef = useRef(null);
  const feature1Ref = useRef(null);
  const feature2Ref = useRef(null);
  const feature3Ref = useRef(null);

  useGSAP(() => {
    const features = [
      feature1Ref.current,
      feature2Ref.current,
      feature3Ref.current,
    ];

    features.forEach((card, index) => {
      gsap.fromTo(
        card,
        {
          y: 50,
          opacity: 0,
        },
        {
          y: 0,
          opacity: 1,
          duration: 1,
          delay: 0.3 * (index + 1),
          scrollTrigger: {
            trigger: card,
            start: "top bottom-=100",
          },
        }
      );
    });
    gsap.fromTo(
      sectionRef.current,
      { opacity: 0 },
      { opacity: 1, duration: 1.5 }
    );
  }, []);

  return (
    <section id="about" ref={sectionRef} className="app-showcase">
      <div className="w-full">
        <div className="showcaselayout">
          {/* left*/}
          <div className="first-project-wrapper" ref={feature1Ref}>
            <div className={"image-wrapper"}>
              <img src="/img/download (2).jpeg" alt="" />
            </div>
            <div className="text-content">
              <h2>
                Interactive Games
              </h2>
              <p className="text-white-50 md:text-xl">
                CodeCraft turns coding into an adventure. Solve challenges, defeat
          enemies, and earn rewards while mastering programming concepts.
              </p>
            </div>
          </div>
          {/*right*/}
          <div className="project-list-wrapper overflow-hidden">
            <div className="project" ref={feature2Ref}>
              <div className="image-wrapper bg-[#ffefdb]">
                <img src="/img/Shinobu.jpeg" alt="" />
              </div>
              <h2>Rewards & Achievements</h2>
               <p className="text-white-50 md:text-xl">
                Earn badges and unlock new levels as you grow your skills
              </p>
            </div>

            <div className="project" ref={feature3Ref}>
              <div className="image-wrapper bg-[#ffe7eb]">
              <img src="/img/Tanjirou.jpeg" alt="" />
              </div>
              <h2>Skill Progression</h2>
               <p className="text-white-50 md:text-xl">
                Level up your coding abilities with every challenge you complete.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
