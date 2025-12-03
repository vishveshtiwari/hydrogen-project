// src/pages/Dashboard/CarbonAccounting.tsx
import React, { useState } from "react";

const CarbonAccounting: React.FC = () => {
  // Simple dummy state just to show some numbers changing on "Calculate"
  const [boilerResult, setBoilerResult] = useState("0.00 tCO₂e");
  const [thermicResult, setThermicResult] = useState("0.00 tCO₂e");
  const [dgResult, setDgResult] = useState("0.00 tCO₂e");
  const [gridResult, setGridResult] = useState("0.00 tCO₂e");
  const [canteenResult, setCanteenResult] = useState("0.00 tCO₂e");
  const [transportResult, setTransportResult] = useState("0.00 tCO₂e");

  const [facilityTotal, setFacilityTotal] = useState("0.00 tCO₂e (Scope 1 + 2)");

  const handleDummyCalc = () => {
    // sirf UI ke liye thoda fake value change kar rahe hain
    setBoilerResult("12.34 tCO₂e");
    setThermicResult("5.67 tCO₂e");
    setDgResult("9.10 tCO₂e");
    setGridResult("20.00 tCO₂e");
    setCanteenResult("1.23 tCO₂e");
    setTransportResult("7.89 tCO₂e");
    setFacilityTotal("56.23 tCO₂e (Scope 1 + 2)");
  };

  // Smooth scroll helper for right-side cards
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  };

  return (
    <div className="space-y-8 pb-10">
      {/* PAGE HEADER */}
      
      {/* TOP GRID: LEFT MINI SIDEBAR + ROADMAP + EMISSION SOURCES */}
      <div className="grid grid-cols-12 gap-6">
        {/* LEFT MINI SIDEBAR (STICKY) */}
        <aside
          className="
            col-span-12 md:col-span-3 lg:col-span-2
            sticky top-4 self-start
            bg-slate-900/80 backdrop-blur-xl
            border border-slate-700/80
            rounded-2xl
            p-4 md:p-5
            flex flex-col gap-6
            h-[calc(100vh-32px)]
            overflow-y-auto
            shadow-lg shadow-black/40
          "
        >
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div className="h-10 w-10 rounded-full bg-emerald-500 flex items-center justify-center text-lg font-bold text-slate-950 shadow-md shadow-emerald-500/40">
                C
              </div>
              <div>
                <p className="text-[11px] font-semibold tracking-[0.22em] text-emerald-400 uppercase">
                  Carbonsim
                </p>
                <p className="text-sm md:text-base text-gray-200">
                  Mid-size Industry Prototype
                </p>
              </div>
            </div>

            <p className="text-[11px] font-semibold tracking-[0.22em] text-gray-400 uppercase mb-2">
              Main
            </p>
            <nav className="space-y-1.5">
              <button
                className="
                  w-full flex items-center justify-between
                  px-3 py-2.5
                  rounded-xl
                  bg-emerald-500/15
                  text-emerald-300
                  text-sm md:text-base
                  font-medium
                  border border-emerald-500/40
                  shadow-sm shadow-emerald-500/20
                  transition-all duration-200
                  hover:bg-emerald-500/25 hover:-translate-y-[1px]
                  hover:shadow-md hover:shadow-emerald-500/30
                "
              >
                <span>Overview &amp; Roadmap</span>
              </button>
              <button
                className="
                  w-full text-left
                  px-3 py-2.5
                  rounded-xl
                  text-sm md:text-base
                  text-gray-300
                  hover:bg-slate-800/80
                  hover:text-white
                  transition-all duration-150
                "
              >
                Data Input
              </button>
              <button
                className="
                  w-full text-left
                  px-3 py-2.5
                  rounded-xl
                  text-sm md:text-base
                  text-gray-300
                  hover:bg-slate-800/80
                  hover:text-white
                  transition-all duration-150
                "
              >
                Reports (ISO / GHG)
              </button>
            </nav>
          </div>

          <div>
            <p className="text-[11px] font-semibold tracking-[0.22em] text-gray-400 uppercase mb-2">
              Scopes / Sources
            </p>
            <nav className="space-y-1.5 text-sm">
              <button
                onClick={() => scrollToSection("src-boiler")}
                className="
                  w-full px-3 py-2.5
                  rounded-xl
                  text-left
                  text-gray-200
                  flex items-center gap-2
                  hover:bg-slate-800/80
                  hover:text-white
                  transition-all duration-150
                  hover:-translate-y-[1px]
                "
              >
                <span className="text-lg">🔥</span> <span className="text-sm md:text-base">Boiler</span>
              </button>
              <button
                onClick={() => scrollToSection("src-thermic")}
                className="
                  w-full px-3 py-2.5
                  rounded-xl
                  text-left
                  text-gray-200
                  flex items-center gap-2
                  hover:bg-slate-800/80
                  hover:text-white
                  transition-all duration-150
                  hover:-translate-y-[1px]
                "
              >
                <span className="text-lg">🛠️</span>{" "}
                <span className="text-sm md:text-base">Thermic Heater</span>
              </button>
              <button
                onClick={() => scrollToSection("src-dg")}
                className="
                  w-full px-3 py-2.5
                  rounded-xl
                  text-left
                  text-gray-200
                  flex items-center gap-2
                  hover:bg-slate-800/80
                  hover:text-white
                  transition-all duration-150
                  hover:-translate-y-[1px]
                "
              >
                <span className="text-lg">⚡</span> <span className="text-sm md:text-base">DG Set</span>
              </button>
              <button
                onClick={() => scrollToSection("src-ac")}
                className="
                  w-full px-3 py-2.5
                  rounded-xl
                  text-left
                  text-gray-200
                  flex items-center gap-2
                  hover:bg-slate-800/80
                  hover:text-white
                  transition-all duration-150
                  hover:-translate-y-[1px]
                "
              >
                <span className="text-lg">❄️</span>{" "}
                <span className="text-sm md:text-base">Air Conditioning / Grid</span>
              </button>
              <button
                onClick={() => scrollToSection("src-canteen")}
                className="
                  w-full px-3 py-2.5
                  rounded-xl
                  text-left
                  text-gray-200
                  flex items-center gap-2
                  hover:bg-slate-800/80
                  hover:text-white
                  transition-all duration-150
                  hover:-translate-y-[1px]
                "
              >
                <span className="text-lg">🍽️</span>{" "}
                <span className="text-sm md:text-base">Canteen</span>
              </button>
              <button
                onClick={() => scrollToSection("src-transport")}
                className="
                  w-full px-3 py-2.5
                  rounded-xl
                  text-left
                  text-gray-200
                  flex items-center gap-2
                  hover:bg-slate-800/80
                  hover:text-white
                  transition-all duration-150
                  hover:-translate-y-[1px]
                "
              >
                <span className="text-lg">🚌</span>{" "}
                <span className="text-sm md:text-base">Company Transport</span>
              </button>
            </nav>
          </div>
        </aside>

        {/* IMPLEMENTATION ROADMAP */}
        <section className="col-span-12 md:col-span-6 lg:col-span-7">
          <div
            className="
              bg-slate-900/80 backdrop-blur-xl
              border border-slate-700/80
              rounded-2xl md:rounded-3xl
              p-6 md:p-7 lg:p-8
              space-y-5
              shadow-xl shadow-black/40
            "
          >
            {/* PAGE HEADER */}
          <div className="flex flex-col items-center text-center gap-3 mt-2">
            <h1 className="text-3xl md:text-4xl font-semibold text-white tracking-tight">
              Mid-size Industry – Carbon Accounting Sandbox
            </h1>
            <p className="text-sm md:text-lg text-gray-300 max-w-3xl">
              Facility with boiler, thermic heater, DG set, AC (grid electricity), canteen gas and
              owned transport.
            </p>
          </div>

            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <p className="text-[11px] md:text-xs tracking-[0.25em] font-semibold text-emerald-400 uppercase">
                  Implementation Roadmap
                </p>
                <p className="text-xs md:text-sm text-gray-400 mt-2">
                  Same 10-step logic, now wired to live calculations for boiler, thermic heater,
                  DG, grid, canteen and transport.
                </p>
              </div>
              <p className="text-xs md:text-sm text-gray-300 font-medium whitespace-nowrap">
                10 Steps
              </p>
            </div>

            <div className="space-y-3.5">
              {[
                {
                  step: "Step 1 – Define scope & users",
                  body: "Clarify facility boundary, scopes (1 & 2), and who will use the tool.",
                  cta: "Scope & roles",
                },
                {
                  step: "Step 2 – Map emission sources",
                  body: "Boiler, thermic heater, DG, AC, canteen fuel, own vehicles.",
                  cta: "Process map",
                },
                {
                  step: "Step 3 – Anchor standards",
                  body: "Align with ISO 14064-1 & GHG Protocol (corporate).",
                  cta: "Standards",
                },
                {
                  step: "Step 4 – Design core data model",
                  body: "Facility → source → activity data → EF → emissions.",
                  cta: "Data model",
                },
                {
                  step: "Step 5 – Build simple HTML UI",
                  body: "Overview + per-source data entry forms (this page).",
                  cta: "UI shell",
                },
                {
                  step: "Step 6 – Create EF and NCV library",
                  body: "Fuel emission factors + net calorific values (GJ/unit).",
                  cta: "EFs & NCVs",
                },
                {
                  step: "Step 7 – Add calculation engine",
                  body: "Activity × EF → tCO₂e with AR5 GWPs.",
                  cta: "Engine",
                },
                {
                  step: "Step 8 – Enable evidence uploads",
                  body: "Attach invoices, fuel logs, meter screenshots.",
                  cta: "Audit",
                },
                {
                  step: "Step 9 – Build reports & dashboards",
                  body: "Facility total, scope breakdown, intensity indicators.",
                  cta: "Reporting",
                },
                {
                  step: "Step 10 – Iterate & extend",
                  body: "Refine UX, then add more sectors or sites.",
                  cta: "Scale-up",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="
                    flex flex-col md:flex-row md:items-center
                    justify-between gap-3
                    bg-slate-900/70
                    border border-slate-700
                    rounded-xl
                    px-4 md:px-5
                    py-3.5
                    transition-all duration-200
                    hover:border-emerald-500/50
                    hover:bg-slate-900
                    hover:-translate-y-[1px]
                    hover:shadow-lg hover:shadow-emerald-500/20
                  "
                >
                  <div>
                    <p className="text-sm md:text-base font-semibold text-gray-100">
                      {item.step}
                    </p>
                    <p className="text-xs md:text-sm text-gray-400 mt-1.5">{item.body}</p>
                  </div>
                  <button
                    className="
                      shrink-0 inline-flex items-center
                      rounded-full
                      border border-emerald-500/70
                      bg-emerald-500/10
                      px-3.5 py-1.5
                      text-xs md:text-sm
                      font-medium text-emerald-300
                      hover:bg-emerald-500/25
                      hover:text-emerald-50
                      transition-all duration-150
                    "
                  >
                    {item.cta}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* EMISSION SOURCES PANEL */}
        <section className="col-span-12 md:col-span-3 lg:col-span-3">
          <div
            className="
              mt-[25px]
              bg-slate-900/80 backdrop-blur-xl
              border border-slate-700/80
              rounded-2xl md:rounded-3xl
              p-6 md:p-7
              space-y-4
              shadow-xl shadow-black/40
            "
          >
            {/* Facility meta info */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4 mb-[15px]">
              <span
                className="
                  inline-flex items-center gap-1
                  px-4 py-1.5
                  text-xs md:text-sm
                  bg-slate-800/60 border border-slate-700
                  rounded-full text-gray-300
                "
              >
                Org:
                <span className="text-sky-400 font-semibold">
                  Sample Manufacturing Pvt Ltd
                </span>
              </span>

              <span
                className="
                  inline-flex items-center gap-1
                  px-4 py-1.5
                  text-xs md:text-sm
                  bg-slate-800/60 border border-slate-700
                  rounded-full text-gray-300
                  mb-[15px]
                "
              >
                Reporting Year:
                <span className="text-gray-100 font-semibold">
                  2025
                </span>
              </span>
            </div>

            <div>
              <p className="text-[11px] md:text-xs tracking-[0.25em] font-semibold text-emerald-400 uppercase">
                Emission Sources — This Facility
              </p>
              <p className="text-xs md:text-sm text-gray-400 mt-2">
                Each card links to a per-source form. All are connected to a simple in-browser
                calculation engine using IPCC-style factors.
              </p>
            </div>

            <div className="space-y-3.5">
              {[
                {
                  icon: "🔥",
                  title: "Boiler – any fossil fuel",
                  text: "Fuel oil, coal, biomass-coal mix, natural gas etc. Scope 1.",
                  link: "Go to boiler activity form →",
                  targetId: "src-boiler",
                },
                {
                  icon: "🛠️",
                  title: "Thermic fluid heater",
                  text: "Fired heater using FO, NG, or other fossil fuel. Scope 1.",
                  link: "Go to thermic heater form →",
                  targetId: "src-thermic",
                },
                {
                  icon: "⚡",
                  title: "DG set (diesel / other)",
                  text: "Backup power generation on diesel, FO, or gas. Scope 1.",
                  link: "Go to DG set form →",
                  targetId: "src-dg",
                },
                {
                  icon: "❄️",
                  title: "Air-conditioning / Grid electricity",
                  text: "Grid electricity use for HVAC and other loads. Scope 2.",
                  link: "Go to grid electricity form →",
                  targetId: "src-ac",
                },
                {
                  icon: "🍽️",
                  title: "Canteen – LPG / NG",
                  text: "Fuel used for cooking in the canteen. Scope 1.",
                  link: "Go to canteen fuel form →",
                  targetId: "src-canteen",
                },
                {
                  icon: "🚌",
                  title: "Owned transport – cars & buses",
                  text: "Company-owned vehicles on petrol, diesel, CNG, etc. Scope 1.",
                  link: "Go to transport form →",
                  targetId: "src-transport",
                },
              ].map((card) => (
                <button
                  key={card.title}
                  type="button"
                  onClick={() => scrollToSection(card.targetId)}
                  className="
                    w-full text-left
                    rounded-xl
                    bg-slate-900/60
                    border border-slate-700
                    px-4 py-3.5
                    space-y-1.5
                    transition-all duration-200
                    hover:border-emerald-500/50
                    hover:bg-slate-900
                    hover:-translate-y-[1px]
                    hover:shadow-md hover:shadow-emerald-500/20
                  "
                >
                  <p className="text-sm md:text-base font-semibold text-gray-100 flex items-center gap-2">
                    <span>{card.icon}</span>
                    <span>{card.title}</span>
                  </p>
                  <p className="text-xs md:text-sm text-gray-400">{card.text}</p>
                  <span className="mt-1 inline-flex text-xs md:text-sm font-medium text-emerald-300 hover:text-emerald-200">
                    {card.link}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* SECOND ROW: FORMS + RESULTS / TEXT PANEL */}
      <div className="grid grid-cols-12 gap-6">
        {/* SOURCE ACTIVITY FORMS */}
        <section className="col-span-12 lg:col-span-8 space-y-4">
          <div
            className="
              bg-slate-900/80 backdrop-blur-xl
              border border-slate-700/80
              rounded-2xl md:rounded-3xl
              p-6 md:p-7 lg:p-8
              space-y-6
              shadow-xl shadow-black/40
            "
          >
            <div>
              <p className="text-[11px] md:text-xs tracking-[0.25em] font-semibold text-emerald-400 uppercase">
                Source Activity Forms
              </p>
              <p className="text-xs md:text-sm text-gray-400 mt-2">
                Boiler, thermic heater, DG, grid electricity, canteen fuel and owned transport.
                Each has its own calculate button.
              </p>
            </div>

            {/* Boiler form */}
            <div id="src-boiler" className="space-y-3 border-t border-slate-700 pt-5">
              <p className="text-sm md:text-base font-semibold text-cyan-300">
                Boiler – fossil fuel consumption (anchor: #src-boiler)
              </p>
              <p className="text-xs md:text-sm text-gray-400">
                Any fired boiler using fuel oil, coal, natural gas, diesel or LPG. Combustion is
                treated as Scope 1.
              </p>

              <div className="grid md:grid-cols-2 gap-5">
                <div className="space-y-3">
                  <label className="block text-xs md:text-sm text-gray-300">
                    Reporting period
                    <select
                      className="
                        mt-1 w-full rounded-lg
                        bg-slate-950/70
                        border border-slate-700
                        px-3 py-2.5
                        text-xs md:text-sm text-gray-100
                        focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                      "
                    >
                      <option>Annual (FY 2024–25)</option>
                      <option>Rolling 12 months</option>
                    </select>
                  </label>

                  <label className="block text-xs md:text-sm text-gray-300">
                    Fuel type
                    <select
                      className="
                        mt-1 w-full rounded-lg
                        bg-slate-950/70
                        border border-slate-700
                        px-3 py-2.5
                        text-xs md:text-sm text-gray-100
                        focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                      "
                    >
                      <option>Fuel Oil</option>
                      <option>Coal</option>
                      <option>Natural Gas</option>
                      <option>Diesel</option>
                      <option>LPG</option>
                    </select>
                  </label>

                  <label className="block text-xs md:text-sm text-gray-300">
                    Fuel consumption
                    <input
                      className="
                        mt-1 w-full rounded-lg
                        bg-slate-950/70
                        border border-slate-700
                        px-3 py-2.5
                        text-xs md:text-sm text-gray-100
                        placeholder:text-gray-500
                        focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                      "
                      placeholder="e.g. 120.5"
                    />
                  </label>

                  <label className="block text-xs md:text-sm text-gray-300">
                    Unit
                    <select
                      className="
                        mt-1 w-full rounded-lg
                        bg-slate-950/70
                        border border-slate-700
                        px-3 py-2.5
                        text-xs md:text-sm text-gray-100
                        focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                      "
                    >
                      <option>GJ (energy)</option>
                      <option>tonnes</option>
                      <option>litres</option>
                    </select>
                  </label>
                </div>

                <div className="space-y-3">
                  <label className="block text-xs md:text-sm text-gray-300">
                    Optional: steam / production
                    <input
                      className="
                        mt-1 w-full rounded-lg
                        bg-slate-950/70
                        border border-slate-700
                        px-3 py-2.5
                        text-xs md:text-sm text-gray-100
                        placeholder:text-gray-500
                        focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                      "
                      placeholder="e.g. 8,000 t steam"
                    />
                  </label>

                  <label className="block text-xs md:text-sm text-gray-300">
                    Data source
                    <select
                      className="
                        mt-1 w-full rounded-lg
                        bg-slate-950/70
                        border border-slate-700
                        px-3 py-2.5
                        text-xs md:text-sm text-gray-100
                        focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                      "
                    >
                      <option>Fuel invoice</option>
                      <option>Meter reading</option>
                    </select>
                  </label>

                  <label className="block text-xs md:text-sm text-gray-300">
                    Data quality
                    <select
                      className="
                        mt-1 w-full rounded-lg
                        bg-slate-950/70
                        border border-slate-700
                        px-3 py-2.5
                        text-xs md:text-sm text-gray-100
                        focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                      "
                    >
                      <option>A – high</option>
                      <option>B – medium</option>
                      <option>C – low</option>
                    </select>
                  </label>

                  <label className="block text-xs md:text-sm text-gray-300">
                    Notes (optional)
                    <textarea
                      className="
                        mt-1 w-full rounded-lg
                        bg-slate-950/70
                        border border-slate-700
                        px-3 py-2.5
                        text-xs md:text-sm text-gray-100
                        min-h-[80px]
                        placeholder:text-gray-500
                        focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                      "
                      placeholder="e.g. Partial year operation, one month shutdown for maintenance"
                    />
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 mt-2">
                <button
                  className="
                    inline-flex items-center
                    rounded-full
                    border border-slate-600
                    bg-slate-900
                    px-4 md:px-5
                    py-2
                    text-xs md:text-sm font-medium
                    text-gray-200
                    hover:bg-slate-800
                    hover:-translate-y-[1px]
                    transition-all duration-150
                  "
                >
                  Attach evidence (invoice, meter)
                </button>
                <button
                  onClick={handleDummyCalc}
                  className="
                    inline-flex items-center
                    rounded-full
                    bg-emerald-500
                    px-5 md:px-6
                    py-2.5
                    text-xs md:text-sm font-semibold
                    text-slate-950
                    shadow-md shadow-emerald-500/30
                    hover:bg-emerald-400
                    hover:-translate-y-[1px]
                    hover:shadow-lg hover:shadow-emerald-500/40
                    transition-all duration-150
                  "
                >
                  Calculate boiler emissions
                </button>
              </div>
            </div>

            {/* Thermic heater form (compact) */}
            <div id="src-thermic" className="space-y-3 border-t border-slate-700 pt-5">
              <p className="text-sm md:text-base font-semibold text-cyan-300">
                Thermic fluid heater (anchor: #src-thermic)
              </p>
              <p className="text-xs md:text-sm text-gray-400">
                Same combustion logic as boiler. You can treat this as a separate source for
                visibility or merge with boiler emissions later.
              </p>

              <div className="grid md:grid-cols-3 gap-4">
                <label className="block text-xs md:text-sm text-gray-300">
                  Fuel type
                  <select
                    className="
                      mt-1 w-full rounded-lg
                      bg-slate-950/70
                      border border-slate-700
                      px-3 py-2.5
                      text-xs md:text-sm text-gray-100
                      focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                    "
                  >
                    <option>Fuel Oil</option>
                    <option>Natural Gas</option>
                  </select>
                </label>
                <label className="block text-xs md:text-sm text-gray-300">
                  Fuel consumption
                  <input
                    className="
                      mt-1 w-full rounded-lg
                      bg-slate-950/70
                      border border-slate-700
                      px-3 py-2.5
                      text-xs md:text-sm text-gray-100
                      placeholder:text-gray-500
                      focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                    "
                    placeholder="e.g. 80"
                  />
                </label>
                <label className="block text-xs md:text-sm text-gray-300">
                  Unit
                  <select
                    className="
                      mt-1 w-full rounded-lg
                      bg-slate-950/70
                      border border-slate-700
                      px-3 py-2.5
                      text-xs md:text-sm text-gray-100
                      focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                    "
                  >
                    <option>GJ (energy)</option>
                    <option>tonnes</option>
                  </select>
                </label>
              </div>

              <div className="flex justify-end mt-1">
                <button
                  onClick={handleDummyCalc}
                  className="
                    inline-flex items-center
                    rounded-full
                    bg-emerald-500
                    px-5 md:px-6
                    py-2.5
                    text-xs md:text-sm font-semibold
                    text-slate-950
                    shadow-md shadow-emerald-500/30
                    hover:bg-emerald-400
                    hover:-translate-y-[1px]
                    hover:shadow-lg hover:shadow-emerald-500/40
                    transition-all duration-150
                  "
                >
                  Calculate thermic heater emissions
                </button>
              </div>
            </div>

            {/* DG set */}
            <div id="src-dg" className="space-y-3 border-t border-slate-700 pt-5">
              <p className="text-sm md:text-base font-semibold text-cyan-300">
                DG set on fossil fuel (anchor: #src-dg)
              </p>
              <p className="text-xs md:text-sm text-gray-400">
                Backup generator running on diesel, FO or gas. Optionally capture kWh generated
                later for intensity metrics.
              </p>

              <div className="grid md:grid-cols-4 gap-4">
                <label className="block text-xs md:text-sm text-gray-300">
                  Fuel type
                  <select
                    className="
                      mt-1 w-full rounded-lg
                      bg-slate-950/70
                      border border-slate-700
                      px-3 py-2.5
                      text-xs md:text-sm text-gray-100
                      focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                    "
                  >
                    <option>Diesel</option>
                    <option>FO</option>
                    <option>Gas</option>
                  </select>
                </label>
                <label className="block text-xs md:text-sm text-gray-300">
                  Fuel consumption
                  <input
                    className="
                      mt-1 w-full rounded-lg
                      bg-slate-950/70
                      border border-slate-700
                      px-3 py-2.5
                      text-xs md:text-sm text-gray-100
                      placeholder:text-gray-500
                      focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                    "
                    placeholder="e.g. 5,000"
                  />
                </label>
                <label className="block text-xs md:text-sm text-gray-300">
                  Unit
                  <select
                    className="
                      mt-1 w-full rounded-lg
                      bg-slate-950/70
                      border border-slate-700
                      px-3 py-2.5
                      text-xs md:text-sm text-gray-100
                      focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                    "
                  >
                    <option>GJ (energy)</option>
                    <option>litres</option>
                  </select>
                </label>
                <label className="block text-xs md:text-sm text-gray-300">
                  Optional: kWh generated
                  <input
                    className="
                      mt-1 w-full rounded-lg
                      bg-slate-950/70
                      border border-slate-700
                      px-3 py-2.5
                      text-xs md:text-sm text-gray-100
                      placeholder:text-gray-500
                      focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                    "
                    placeholder="e.g. 25,000 kWh"
                  />
                </label>
              </div>

              <div className="flex justify-end mt-1">
                <button
                  onClick={handleDummyCalc}
                  className="
                    inline-flex items-center
                    rounded-full
                    bg-emerald-500
                    px-5 md:px-6
                    py-2.5
                    text-xs md:text-sm font-semibold
                    text-slate-950
                    shadow-md shadow-emerald-500/30
                    hover:bg-emerald-400
                    hover:-translate-y-[1px]
                    hover:shadow-lg hover:shadow-emerald-500/40
                    transition-all duration-150
                  "
                >
                  Calculate DG emissions
                </button>
              </div>
            </div>

            {/* Grid electricity */}
            <div id="src-ac" className="space-y-3 border-t border-slate-700 pt-5">
              <p className="text-sm md:text-base font-semibold text-cyan-300">
                Air-conditioning / Grid electricity (anchor: #src-ac)
              </p>
              <p className="text-xs md:text-sm text-gray-400">
                Grid electricity consumption for HVAC, lighting and other loads. Uses a single
                grid emission factor (tCO₂/MWh).
              </p>

              <div className="grid md:grid-cols-4 gap-4">
                <label className="block text-xs md:text-sm text-gray-300">
                  Reporting period
                  <select
                    className="
                      mt-1 w-full rounded-lg
                      bg-slate-950/70
                      border border-slate-700
                      px-3 py-2.5
                      text-xs md:text-sm text-gray-100
                      focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                    "
                  >
                    <option>Annual (FY 2024–25)</option>
                  </select>
                </label>
                <label className="block text-xs md:text-sm text-gray-300">
                  Electricity consumption
                  <input
                    className="
                      mt-1 w-full rounded-lg
                      bg-slate-950/70
                      border border-slate-700
                      px-3 py-2.5
                      text-xs md:text-sm text-gray-100
                      placeholder:text-gray-500
                      focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                    "
                    placeholder="e.g. 1,200,000"
                  />
                </label>
                <label className="block text-xs md:text-sm text-gray-300">
                  Unit
                  <select
                    className="
                      mt-1 w-full rounded-lg
                      bg-slate-950/70
                      border border-slate-700
                      px-3 py-2.5
                      text-xs md:text-sm text-gray-100
                      focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                    "
                  >
                    <option>kWh</option>
                    <option>MWh</option>
                  </select>
                </label>
                <label className="block text-xs md:text-sm text-gray-300">
                  Data source
                  <select
                    className="
                      mt-1 w-full rounded-lg
                      bg-slate-950/70
                      border border-slate-700
                      px-3 py-2.5
                      text-xs md:text-sm text-gray-100
                      focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                    "
                  >
                    <option>Utility bill</option>
                    <option>Meter reading</option>
                  </select>
                </label>
              </div>

              <div className="flex justify-end mt-1">
                <button
                  onClick={handleDummyCalc}
                  className="
                    inline-flex items-center
                    rounded-full
                    bg-emerald-500
                    px-5 md:px-6
                    py-2.5
                    text-xs md:text-sm font-semibold
                    text-slate-950
                    shadow-md shadow-emerald-500/30
                    hover:bg-emerald-400
                    hover:-translate-y-[1px]
                    hover:shadow-lg hover:shadow-emerald-500/40
                    transition-all duration-150
                  "
                >
                  Calculate grid electricity emissions
                </button>
              </div>
            </div>

            {/* Canteen */}
            <div id="src-canteen" className="space-y-3 border-t border-slate-700 pt-5">
              <p className="text-sm md:text-base font-semibold text-cyan-300">
                Canteen – LPG / Natural Gas (anchor: #src-canteen)
              </p>
              <p className="text-xs md:text-sm text-gray-400">
                Fuel used for cooking in the canteen. LPG cylinders or piped natural gas, treated
                as Scope 1 stationary combustion.
              </p>

              <div className="grid md:grid-cols-4 gap-4">
                <label className="block text-xs md:text-sm text-gray-300">
                  Fuel type
                  <select
                    className="
                      mt-1 w-full rounded-lg
                      bg-slate-950/70
                      border border-slate-700
                      px-3 py-2.5
                      text-xs md:text-sm text-gray-100
                      focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                    "
                  >
                    <option>LPG</option>
                    <option>Natural Gas</option>
                  </select>
                </label>
                <label className="block text-xs md:text-sm text-gray-300">
                  Fuel consumption
                  <input
                    className="
                      mt-1 w-full rounded-lg
                      bg-slate-950/70
                      border border-slate-700
                      px-3 py-2.5
                      text-xs md:text-sm text-gray-100
                      placeholder:text-gray-500
                      focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                    "
                    placeholder="e.g. 3.5"
                  />
                </label>
                <label className="block text-xs md:text-sm text-gray-300">
                  Unit
                  <select
                    className="
                      mt-1 w-full rounded-lg
                      bg-slate-950/70
                      border border-slate-700
                      px-3 py-2.5
                      text-xs md:text-sm text-gray-100
                      focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                    "
                  >
                    <option>GJ (energy)</option>
                    <option>kg</option>
                  </select>
                </label>
                <label className="block text-xs md:text-sm text-gray-300">
                  Data source
                  <select
                    className="
                      mt-1 w-full rounded-lg
                      bg-slate-950/70
                      border border-slate-700
                      px-3 py-2.5
                      text-xs md:text-sm text-gray-100
                      focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                    "
                  >
                    <option>Gas invoice</option>
                    <option>Meter reading</option>
                  </select>
                </label>
              </div>

              <div className="flex justify-end mt-1">
                <button
                  onClick={handleDummyCalc}
                  className="
                    inline-flex items-center
                    rounded-full
                    bg-emerald-500
                    px-5 md:px-6
                    py-2.5
                    text-xs md:text-sm font-semibold
                    text-slate-950
                    shadow-md shadow-emerald-500/30
                    hover:bg-emerald-400
                    hover:-translate-y-[1px]
                    hover:shadow-lg hover:shadow-emerald-500/40
                    transition-all duration-150
                  "
                >
                  Calculate canteen emissions
                </button>
              </div>
            </div>

            {/* Transport */}
            <div id="src-transport" className="space-y-3 border-t border-slate-700 pt-5">
              <p className="text-sm md:text-base font-semibold text-cyan-300">
                Company-owned transport (anchor: #src-transport)
              </p>
              <p className="text-xs md:text-sm text-gray-400">
                Cars, buses and other owned vehicles. Prototype assumes activity is entered as
                fuel consumption by fuel type.
              </p>

              <div className="grid md:grid-cols-4 gap-4">
                <label className="block text-xs md:text-sm text-gray-300">
                  Fuel type
                  <select
                    className="
                      mt-1 w-full rounded-lg
                      bg-slate-950/70
                      border border-slate-700
                      px-3 py-2.5
                      text-xs md:text-sm text-gray-100
                      focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                    "
                  >
                    <option>Diesel</option>
                    <option>Petrol</option>
                    <option>CNG</option>
                  </select>
                </label>
                <label className="block text-xs md:text-sm text-gray-300">
                  Fuel consumption
                  <input
                    className="
                      mt-1 w-full rounded-lg
                      bg-slate-950/70
                      border border-slate-700
                      px-3 py-2.5
                      text-xs md:text-sm text-gray-100
                      placeholder:text-gray-500
                      focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                    "
                    placeholder="e.g. 12,000"
                  />
                </label>
                <label className="block text-xs md:text-sm text-gray-300">
                  Unit
                  <select
                    className="
                      mt-1 w-full rounded-lg
                      bg-slate-950/70
                      border border-slate-700
                      px-3 py-2.5
                      text-xs md:text-sm text-gray-100
                      focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                    "
                  >
                    <option>litres</option>
                    <option>GJ (energy)</option>
                  </select>
                </label>
                <label className="block text-xs md:text-sm text-gray-300">
                  Optional: km travelled
                  <input
                    className="
                      mt-1 w-full rounded-lg
                      bg-slate-950/70
                      border border-slate-700
                      px-3 py-2.5
                      text-xs md:text-sm text-gray-100
                      placeholder:text-gray-500
                      focus:outline-none focus:ring-2 focus:ring-emerald-500/60
                    "
                    placeholder="e.g. 80,000 km"
                  />
                </label>
              </div>

              <div className="flex justify-end mt-1">
                <button
                  onClick={handleDummyCalc}
                  className="
                    inline-flex items-center
                    rounded-full
                    bg-emerald-500
                    px-5 md:px-6
                    py-2.5
                    text-xs md:text-sm font-semibold
                    text-slate-950
                    shadow-md shadow-emerald-500/30
                    hover:bg-emerald-400
                    hover:-translate-y-[1px]
                    hover:shadow-lg hover:shadow-emerald-500/40
                    transition-all duration-150
                  "
                >
                  Calculate transport emissions
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* RESULTS + EXPLANATORY STEPS */}
        <section className="col-span-12 lg:col-span-4">
          {/* Prototype results panel */}
          <div
            className="
              sticky top-4
              h-[calc(100vh-32px)]
              flex flex-col
              overflow-y-auto
              bg-slate-900/90 backdrop-blur-xl
              border border-slate-800
              rounded-3xl
              px-6 py-8
              shadow-2xl shadow-black/30
              gap-5
            "
          >

            <div>
              <p className="text-[30px] md:text-xs tracking-[0.25em] font-semibold text-emerald-400 uppercase text-center mb-[10px]">
                Prototype results panel
              </p>
              <p className="text-[15px] md:text-sm text-gray-400 mt-2 mb-[20px]" >
                IPCC-style fuel emission factors (tCO₂/TJ + kg/TJ for CH₄, N₂O), default NCVs
                (GJ/unit) and AR5 GWPs (CO₂=1, CH₄=28, N₂O=265) for all major sources.
              </p>
            </div>

            <div className="space-y-3.5 mt-[30px]">
              <div className="rounded-xl bg-slate-900/70 border border-slate-700 px-4 py-3.5 space-y-1.5">
                <p className="text-[15px] md:text-sm font-semibold text-gray-200">
                  Boiler – Live Result
                </p>
                <p className="text-sm md:text-lg font-bold text-emerald-300">{boilerResult}</p>
                <p className="text-[11px] md:text-xs text-gray-400">
                  Enter boiler fuel data and click &quot;Calculate boiler emissions&quot; to see a
                  detailed breakdown here.
                </p>
              </div>

              <div className="rounded-xl bg-slate-900/70 border border-slate-700 px-4 py-3.5 space-y-1.5 mt-[15px]">
                <p className="text-[15px] md:text-sm font-semibold text-gray-200">
                  Other sources – Live results
                </p>
                <ul className="text-[11px] md:text-xs text-gray-300 space-y-0.5">
                  <li>Thermic heater: {thermicResult}</li>
                  <li>DG set: {dgResult}</li>
                  <li>Grid electricity: {gridResult}</li>
                  <li>Canteen fuel: {canteenResult}</li>
                  <li>Transport: {transportResult}</li>
                </ul>
              </div>

              <div className="rounded-xl bg-slate-900/70 border border-slate-700 px-4 py-3.5 space-y-1.5 mt-[20px]">
                <p className="text-[15px] md:text-sm font-semibold text-gray-200">
                  Facility snapshot
                </p>
                <p className="text-sm md:text-lg font-bold text-emerald-300">{facilityTotal}</p>
                <p className="text-[11px] md:text-xs text-gray-400 mt-1">
                  For now, this is simply the sum of all source modules: boiler, thermic heater,
                  DG, grid electricity, canteen and transport. In a full build, you can wire this to
                  trend dashboards.
                </p>
              </div>
            </div>
          </div>

         
        </section>
      </div>
    </div>
  );
};

export default CarbonAccounting;
