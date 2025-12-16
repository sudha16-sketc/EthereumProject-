import React, { useState } from "react";
import "./Signup.css";
import gsap from "gsap";
import { useEffect } from "react";

import { useGSAP } from "@gsap/react";
import { ethers } from "ethers";

export let signer = null;
export let userAccount = null;

const Signup = () => {
  const [account, setAccount] = useState(null);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("");
  const [isLogin, setIsLogin] = useState(false); // toggle between login/signup
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  //  Connect wallet function
  const connectWallet = async () => {
    if (!window.ethereum) {
      alert("MetaMask not detected! Please install MetaMask extension.");
      return;
    }
    try {
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });
      setAccount(accounts[0]);
      userAccount = accounts[0];
      localStorage.setItem("walletAddress", accounts[0]);

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signerInstance = await provider.getSigner();
      signer = signerInstance;

      setStatus("Wallet connected successfully!");
      console.log("Connected account:", accounts[0]);
    } catch (error) {
      console.error("User rejected request:", error);
      setStatus("Wallet connection failed!");
    }
  };


  //Disconnect wallet
  const disconnectWallet = () => {
    setAccount(null);
    localStorage.removeItem("walletAddress");
    setIsAuthenticated(false);
    setStatus("Wallet disconnected.");
  };

  // Signup
  const handleSignup = async (e) => {
    e.preventDefault();

    if (!username || !email || !password) {
      alert("Please fill in all fields!");
      return;
    }

    try {
      const response = await fetch("http://localhost:5000/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password, walletAddress: account }),
      });

      const data = await response.json();
      if (response.ok) {
        setStatus("Signup successful!");
        alert("Signup successful!");
        setIsAuthenticated(true);
        setUsername("");
        setEmail("");
        setPassword("");
      } else {
        setStatus(data.message);
        alert(data.message);
      }
    } catch (err) {
      console.error(err);
      setStatus("Server error. Try again later.");
    }
  };

  // Login
  const handleLogin = async (e) => {
    e.preventDefault();

    if (!email || !password) {
      alert("Please fill in all fields!");
      return;
    }

    try {
      const response = await fetch("http://localhost:5000/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      if (response.ok) {
        alert("Login successful!");
        setIsAuthenticated(true);
      } else {
        alert(data.message);
      }
    } catch (err) {
      console.error(err);
      alert("Server error. Try again later.");
    }
  };

  // Logout
  const handleSignout = async () => {
    try {
      await fetch("http://localhost:5000/api/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });

      alert("Logout successful!");
      setAccount(null);
      localStorage.removeItem("walletAddress");
      setIsAuthenticated(false);
      window.location.href = "/";
    } catch (err) {
      console.error(err);
      alert("Logout failed. Try again later.");
    }
  };

  useEffect(() => {
  const checkAuth = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/check-auth", {
        method: "GET",
        credentials: "include",
      });

      const data = await res.json();
      if (data.authenticated) {
        setIsAuthenticated(true);
      }
    } catch (err) {
      console.error("Auth check failed:", err);
    }
  };

  checkAuth();
}, []);


  // GSAP animations (unchanged)
  useGSAP(() => {
    gsap.from(".left-container", {
      y: -700,
      opacity: 0,
      duration: 1,
      delay: 0.2,
      ease: "power3.out",
    });

    gsap.from(".last-container", {
      y: -700,
      opacity: 0,
      duration: 1,
      delay: 0.2,
      ease: "power3.out",
    });

    gsap.from(".right-container", {
      y: 700,
      opacity: 0,
      duration: 1,
      delay: 0.2,
      ease: "power3.out",
    });

    gsap.from(".h12", {
      x: -700,
      opacity: 0,
      duration: 1,
      delay: 0.9,
      ease: "power3.out",
    });

    gsap.from(".h11", {
      x: 700,
      opacity: 0,
      duration: 1,
      delay: 0.9,
      ease: "power3.out",
    });

    gsap.from(".triangle", {
      y: 700,
      opacity: 0,
      duration: 2,
      delay: 0.2,
      ease: "power3.out",
    });

    gsap.from(".connectbtn", {
      x: 700,
      opacity: 0,
      duration: 2,
      delay: 0.2,
      ease: "power3.out",
    });

    gsap.from(".apperbtn1", {
      x: 900,
      opacity: 0,
      duration: 2,
      delay: 0.2,
      ease: "power3.out",
    });
  });

  return (
    <div className="signup-container Signup relative">
      <div className="left-container">
        <h1 className="h12">CODE CRAFT</h1>

        <div className="toggle-buttons align-center ">
          <button
            className={!isLogin ? "active-btn" : ""}
            onClick={() => setIsLogin(false)}
          >
            Sign Up
          </button>
          <button
            className={isLogin ? "active-btn" : ""}
            onClick={() => setIsLogin(true)}
          >
            Login
          </button>
        </div>

        {!isLogin ? (
          <form className="form" onSubmit={handleSignup}>
            <input
              type="text"
              placeholder="Enter username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="submit">SIGN UP</button>
          </form>
        ) : (
          <form className="form" onSubmit={handleLogin}>
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="submit">LOGIN</button>
          </form>
        )}

        <div className="alt-buttons">
          OR
          <button
            type="button"
            className="google-btn"
            onClick={() =>
              (window.location.href = "http://localhost:5000/auth/google")
            }
          >
            Sign in with Google
          </button>
          {isAuthenticated && (
            <button
              className="connectbtn rounded bg-red-500 font-bold text-white hover:bg-red-600"
              onClick={handleSignout}
            >
              SIGN OUT
            </button>
          )}
        </div>
      </div>

      <div className="right-container">
        <div className="triangle"></div>
      </div>

      <div className="last-container">
        <h1 className="h11">CODE CRAFT</h1>
        <p>Connect your MetaMask wallet to get rewards!</p>
        <div className="inline">
          <button
            className="connectbtn left-2 w-50"
            type="button"
            onClick={connectWallet}
          >
            {account
              ? `Connected: ${account.slice(0, 6)}...${account.slice(-4)}`
              : "CONNECT WALLET"}
          </button>
          {account && (
            <button
              className="connectbtn right-2 rounded bg-red-500 font-bold text-white hover:bg-red-600"
              type="button"
              onClick={disconnectWallet}
            >
              DISCONNECT
            </button>
          )}
        </div>
      </div>

      <button
        className="apperbtn1 absolute bottom-10 left-10 px-3 py-1 rounded bg-yellow-400 font-bold text-black"
        onClick={() => window.history.back()}
      >
        ⬅ BACK
      </button>
    </div>
  );
};

export default Signup;
