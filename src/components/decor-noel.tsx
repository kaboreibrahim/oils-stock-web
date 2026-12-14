"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

import styles from "./decor-noel.module.css";

/**
 * Décor de fin d'année : guirlande lumineuse en haut de l'écran et neige qui tombe.
 * Monté dans le layout racine, il couvre toutes les pages : application, connexion, scan et
 * hors-ligne. Il ne capte aucun clic (pointer-events: none) et s'efface seul
 * hors de la période des fêtes : aucun nouveau déploiement n'est nécessaire pour le retirer.
 */

/** Période d'affichage : du 1er décembre au 6 janvier inclus (date du navigateur). */
function estPeriodeDesFetes(date = new Date()) {
  const mois = date.getMonth();
  return mois === 11 || (mois === 0 && date.getDate() <= 6);
}

const sansAbonnement = () => () => {};

/** Faux côté serveur : le décor n'apparaît qu'une fois dans le navigateur (pas d'écart d'hydratation). */
function usePeriodeDesFetes() {
  return useSyncExternalStore(sansAbonnement, () => estPeriodeDesFetes(), () => false);
}

const REQUETE_REDUIT = "(prefers-reduced-motion: reduce)";

function useMouvementsReduits() {
  return useSyncExternalStore(
    (prevenir) => {
      const media = matchMedia(REQUETE_REDUIT);
      media.addEventListener("change", prevenir);
      return () => media.removeEventListener("change", prevenir);
    },
    () => matchMedia(REQUETE_REDUIT).matches,
    () => true,
  );
}

export function DecorNoel() {
  const fetes = usePeriodeDesFetes();
  const reduit = useMouvementsReduits();
  if (!fetes) return null;
  return (
    <>
      {/* Mouvements réduits demandés par l'appareil : guirlande fixe, pas de neige */}
      {!reduit && <Neige />}
      <Guirlande />
    </>
  );
}

/* ============================ Guirlande ============================ */

/** Largeur d'un feston en pixels : une ampoule au creux de chaque feston. */
const FESTON = 48;
/** 64 festons = 3 072 px : couvre les grands écrans, le surplus est masqué. */
const NB_FESTONS = 64;
/** Rouge, or, vert, bleu, orange, rose. */
const COULEURS = ["#e53935", "#fbc02d", "#43a047", "#1e88e5", "#f08a2c", "#d81b60"];
/** Durée d'un scintillement, en secondes (reprise dans le CSS). */
const CYCLE = 2.4;

const FIL = `M0 2 ${Array.from({ length: NB_FESTONS }, (_, i) => `Q${i * FESTON + FESTON / 2} 20 ${(i + 1) * FESTON} 2`).join(" ")}`;
/** Ampoule en forme de poire, culot en haut (y = 0). */
const AMPOULE = "M0 3.5C4.8 4.5 5.3 10 4.1 13C3.1 15.6 1.3 17.2 0 17.2C-1.3 17.2-3.1 15.6-4.1 13C-5.3 10-4.8 4.5 0 3.5Z";

function Guirlande() {
  const largeur = FESTON * NB_FESTONS;
  return (
    <div className={styles.guirlande} aria-hidden="true">
      <svg width={largeur} height={32} viewBox={`0 0 ${largeur} 32`}>
        <defs>
          {COULEURS.map((couleur, k) => (
            <radialGradient key={couleur} id={`noel-halo-${k}`}>
              <stop offset="0%" stopColor={couleur} stopOpacity="0.85" />
              <stop offset="100%" stopColor={couleur} stopOpacity="0" />
            </radialGradient>
          ))}
        </defs>
        <path d={FIL} className={styles.fil} />
        {Array.from({ length: NB_FESTONS }, (_, i) => {
          const k = i % COULEURS.length;
          // Deux groupes qui s'allument en alternance, légèrement décalés entre eux
          const retard = { animationDelay: `-${((i % 2) * CYCLE) / 2 + ((i * 0.37) % 0.6)}s` };
          const balance = { animationDelay: `-${(i * 0.71) % 3.2}s` };
          return (
            <g key={i} transform={`translate(${i * FESTON + FESTON / 2} 11)`}>
              <g className={styles.balance} style={balance}>
                <circle cx="0" cy="11" r="11" fill={`url(#noel-halo-${k})`} className={styles.halo} style={retard} />
                <rect x="-2.6" y="0" width="5.2" height="4.6" rx="1.2" className={styles.culot} />
                <path d={AMPOULE} fill={COULEURS[k]} className={styles.ampoule} style={retard} />
                <ellipse cx="-1.6" cy="8.5" rx="1" ry="2.4" fill="#fff" opacity="0.6" />
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ============================== Neige ============================== */

type Flocon = {
  x: number;
  y: number;
  rayon: number;
  /** Vitesse de chute, en pixels par seconde. */
  vitesse: number;
  /** Balancement de gauche à droite. */
  amplitude: number;
  frequence: number;
  phase: number;
  opacite: number;
  /** Cristal à six branches (sinon simple point). */
  cristal: boolean;
  angle: number;
  rotation: number;
};

/** Léger vent vers la droite, en pixels par seconde. */
const VENT = 8;
/** Liseré sombre autour des flocons : la neige reste visible sur les fonds clairs. */
const LISERE = "rgba(60, 85, 120, 0.3)";

function nouveauFlocon(largeur: number, hauteur: number, enHaut: boolean): Flocon {
  const cristal = Math.random() < 0.12;
  const rayon = cristal ? 4 + Math.random() * 4 : 1 + Math.random() * 2.4;
  return {
    x: Math.random() * largeur,
    y: enHaut ? -rayon * 2 - Math.random() * 60 : Math.random() * hauteur,
    rayon,
    vitesse: 20 + rayon * 9 + Math.random() * 22,
    amplitude: 8 + Math.random() * 26,
    frequence: 0.3 + Math.random() * 0.7,
    phase: Math.random() * Math.PI * 2,
    opacite: 0.6 + Math.random() * 0.4,
    cristal,
    angle: Math.random() * Math.PI,
    rotation: (Math.random() - 0.5) * 1.4,
  };
}

function dessinerPoint(ctx: CanvasRenderingContext2D, x: number, y: number, rayon: number) {
  ctx.beginPath();
  ctx.arc(x, y, rayon + 0.8, 0, Math.PI * 2);
  ctx.fillStyle = LISERE;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, rayon, 0, Math.PI * 2);
  ctx.fillStyle = "#fff";
  ctx.fill();
}

function dessinerCristal(ctx: CanvasRenderingContext2D, x: number, y: number, rayon: number, angle: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  for (let branche = 0; branche < 6; branche++) {
    ctx.rotate(Math.PI / 3);
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -rayon);
    ctx.moveTo(0, -rayon * 0.55);
    ctx.lineTo(rayon * 0.3, -rayon * 0.82);
    ctx.moveTo(0, -rayon * 0.55);
    ctx.lineTo(-rayon * 0.3, -rayon * 0.82);
  }
  ctx.lineCap = "round";
  ctx.strokeStyle = LISERE;
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

function Neige() {
  const toile = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = toile.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let largeur = 0;
    let hauteur = 0;
    let image = 0;
    let avant = performance.now();
    const flocons: Flocon[] = [];

    const dimensionner = () => {
      const densite = Math.min(window.devicePixelRatio || 1, 2);
      largeur = window.innerWidth;
      hauteur = window.innerHeight;
      canvas.width = Math.round(largeur * densite);
      canvas.height = Math.round(hauteur * densite);
      ctx.setTransform(densite, 0, 0, densite, 0, 0);
      // Environ un flocon pour 12 000 px², plafonné : discret sur mobile, fourni sur grand écran
      const cible = Math.min(120, Math.max(24, Math.round((largeur * hauteur) / 12000)));
      while (flocons.length < cible) flocons.push(nouveauFlocon(largeur, hauteur, false));
      flocons.length = cible;
    };

    const animer = (maintenant: number) => {
      // Onglet revenu au premier plan : pas de bond après la pause
      const dt = Math.min((maintenant - avant) / 1000, 0.05);
      avant = maintenant;
      const t = maintenant / 1000;
      ctx.clearRect(0, 0, largeur, hauteur);
      for (const f of flocons) {
        f.y += f.vitesse * dt;
        f.x += VENT * dt;
        f.angle += f.rotation * dt;
        if (f.y - f.rayon * 2 > hauteur) Object.assign(f, nouveauFlocon(largeur, hauteur, true));
        if (f.x > largeur + 40) f.x -= largeur + 80;
        const x = f.x + Math.sin(t * f.frequence + f.phase) * f.amplitude;
        ctx.globalAlpha = f.opacite;
        if (f.cristal) dessinerCristal(ctx, x, f.y, f.rayon, f.angle);
        else dessinerPoint(ctx, x, f.y, f.rayon);
      }
      ctx.globalAlpha = 1;
      image = requestAnimationFrame(animer);
    };

    dimensionner();
    image = requestAnimationFrame(animer);
    window.addEventListener("resize", dimensionner);
    return () => {
      cancelAnimationFrame(image);
      window.removeEventListener("resize", dimensionner);
    };
  }, []);

  return <canvas ref={toile} className={styles.neige} aria-hidden="true" />;
}
