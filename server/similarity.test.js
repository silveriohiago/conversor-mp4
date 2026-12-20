import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreSimilarity } from './similarity.js';
test('mesmo criador e titulo igual passa de 85',()=>{const r=scoreSimilarity({title:'Pobre rico teste',uploader:'Tiririca'},{title:'Pobre rico teste',uploader:'Tiririca'});assert.ok(r.similarity>85);});
test('sem relacao fica baixo',()=>{const r=scoreSimilarity({title:'Pobre rico',uploader:'A'},{title:'Receita bolo',uploader:'B'});assert.ok(r.similarity<30);});
