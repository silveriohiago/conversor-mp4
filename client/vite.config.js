import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// VITE_BASE=/conversor-mp4/ no GitHub Pages; '/' no GCP (mesma origem).
export default defineConfig({ base: process.env.VITE_BASE || '/', root:'client', plugins:[react()], build:{ outDir:'../dist', emptyOutDir:true }, server:{ port:5173, proxy:{ '/api':'http://localhost:3001' } } });
