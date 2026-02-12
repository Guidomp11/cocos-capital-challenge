import { env } from '../config/env.js';
import { AppDataSource } from '../data-source.js';

export const queryAnalyzer = async (query: string, params: any[] = []) => {
  if (env.NODE_ENV === 'production') {
    console.warn("Query analysis is only available in development mode.");
    return;
  }
  
  const result = await AppDataSource.query(`EXPLAIN ANALYZE ${query}`, params);
  console.log("--------------------------------------------");
  console.log("Query Analysis Result:", result);
  console.log("--------------------------------------------");
  return result;
}