/**
 * SQL Parser API Routes
 * Express routes for SQL parsing and formatting operations
 * 
 * TODO: CRITICAL - Migrate all SQL processing to use rawsql-ts properly
 * Currently using basic service wrapper, but should use rawsql-ts directly
 * for proper SQL parsing, CTE handling, and query analysis.
 * See original PGlite implementation for reference patterns.
 */

import { Router, Request, Response } from 'express';
import { createSqlParserService, SqlFormattingOptions } from '@core/services/sql-parser-service';
import { rateLimit } from 'express-rate-limit';
import { body, validationResult } from 'express-validator';

export interface SqlParserRouteConfig {
  readonly parserService: ReturnType<typeof createSqlParserService>;
  readonly defaultFormattingOptions: SqlFormattingOptions;
}

// Rate limiting for parsing operations
const parsingLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // Allow more parsing operations than file operations
  message: 'Too many parsing requests, please try again later'
});

// Input validation
const parseQueryValidation = [
  body('sql').isString().isLength({ min: 1 }).trim()
];

const formatQueryValidation = [
  body('sql').isString().isLength({ min: 1 }).trim(),
  body('options').optional().isObject(),
  body('options.indent').optional().isString(),
  body('options.uppercase').optional().isBoolean(),
  body('options.linesBetweenQueries').optional().isInt({ min: 0, max: 10 }),
  body('options.maxLineLength').optional().isInt({ min: 50, max: 500 }),
  body('options.preserveComments').optional().isBoolean()
];

export const createSqlParserRouter = (config: SqlParserRouteConfig): Router => {
  const router = Router();
  const { parserService } = config;

  // Apply rate limiting to all routes
  router.use(parsingLimit);

  // Parse SQL query
  router.post('/parse', parseQueryValidation, async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation error', 
          details: errors.array() 
        });
      }

      const { sql } = req.body;
      const result = parserService.parseQuery(sql);

      return res.json({
        success: true,
        result: {
          isValid: result.isValid,
          errors: result.errors,
          warnings: result.warnings,
          hasQuery: !!result.query
        }
      });

    } catch (error) {
      return res.status(500).json({ 
        error: 'Failed to parse SQL',
        message: (error as Error).message 
      });
    }
  });

  // Format SQL query
  router.post('/format', formatQueryValidation, async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation error', 
          details: errors.array() 
        });
      }

      const { sql, options } = req.body;
      const result = parserService.formatQuery(sql, options);

      return res.json({
        success: true,
        result: {
          formattedSql: result.formattedSql,
          success: result.success,
          errors: result.errors
        }
      });

    } catch (error) {
      return res.status(500).json({ 
        error: 'Failed to format SQL',
        message: (error as Error).message 
      });
    }
  });

  // Validate SQL syntax
  router.post('/validate', parseQueryValidation, async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation error', 
          details: errors.array() 
        });
      }

      const { sql } = req.body;
      const result = parserService.validateSyntax(sql);

      return res.json({
        success: true,
        validation: {
          isValid: result.isValid,
          errors: result.errors,
          warnings: result.warnings
        }
      });

    } catch (error) {
      return res.status(500).json({ 
        error: 'Failed to validate SQL',
        message: (error as Error).message 
      });
    }
  });

  // Extract table names from query
  router.post('/extract/tables', parseQueryValidation, async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation error', 
          details: errors.array() 
        });
      }

      const { sql } = req.body;
      const tables = parserService.extractTableNames(sql);

      return res.json({
        success: true,
        tables
      });

    } catch (error) {
      return res.status(500).json({ 
        error: 'Failed to extract table names',
        message: (error as Error).message 
      });
    }
  });

  // Extract column names from query
  router.post('/extract/columns', parseQueryValidation, async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation error', 
          details: errors.array() 
        });
      }

      const { sql } = req.body;
      const columns = parserService.extractColumnNames(sql);

      return res.json({
        success: true,
        columns
      });

    } catch (error) {
      return res.status(500).json({ 
        error: 'Failed to extract column names',
        message: (error as Error).message 
      });
    }
  });

  // Check for CTE clause
  router.post('/analyze/cte', parseQueryValidation, async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation error', 
          details: errors.array() 
        });
      }

      const { sql } = req.body;
      const hasCte = parserService.hasCteClause(sql);

      return res.json({
        success: true,
        hasCte
      });

    } catch (error) {
      return res.status(500).json({ 
        error: 'Failed to analyze CTE',
        message: (error as Error).message 
      });
    }
  });

  // Convert CTE to simple query
  router.post('/convert/cte-to-simple', parseQueryValidation, async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation error', 
          details: errors.array() 
        });
      }

      const { sql } = req.body;
      const result = parserService.convertCteToSimple(sql);

      return res.json({
        success: true,
        result: {
          formattedSql: result.formattedSql,
          success: result.success,
          errors: result.errors
        }
      });

    } catch (error) {
      return res.status(500).json({ 
        error: 'Failed to convert CTE query',
        message: (error as Error).message 
      });
    }
  });

  // Analyze query complexity
  router.post('/analyze/complexity', parseQueryValidation, async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation error', 
          details: errors.array() 
        });
      }

      const { sql } = req.body;
      const analysis = parserService.analyzeQueryComplexity(sql);

      return res.json({
        success: true,
        analysis
      });

    } catch (error) {
      return res.status(500).json({ 
        error: 'Failed to analyze query complexity',
        message: (error as Error).message 
      });
    }
  });

  return router;
};