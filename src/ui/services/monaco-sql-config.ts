/**
 * Monaco Editor SQL Language Configuration
 * PostgreSQL-specific syntax highlighting and auto-completion
 */

import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';

// PostgreSQL keywords and functions
const POSTGRESQL_KEYWORDS = [
  'SELECT', 'FROM', 'WHERE', 'JOIN', 'INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER',
  'ON', 'AS', 'AND', 'OR', 'NOT', 'NULL', 'TRUE', 'FALSE',
  'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE',
  'CREATE', 'TABLE', 'INDEX', 'VIEW', 'SEQUENCE', 'SCHEMA', 'DATABASE',
  'ALTER', 'DROP', 'TRUNCATE', 'RENAME',
  'PRIMARY', 'KEY', 'FOREIGN', 'REFERENCES', 'UNIQUE', 'CHECK', 'DEFAULT',
  'CONSTRAINT', 'COLUMN', 'ADD', 'MODIFY',
  'WITH', 'RECURSIVE', 'CTE', 'UNION', 'INTERSECT', 'EXCEPT',
  'GROUP', 'BY', 'HAVING', 'ORDER', 'LIMIT', 'OFFSET',
  'CASE', 'WHEN', 'THEN', 'ELSE', 'END',
  'DISTINCT', 'ALL', 'EXISTS', 'IN', 'BETWEEN', 'LIKE', 'ILIKE',
  'IS', 'SIMILAR', 'TO', 'REGEXP', 'MATCH',
  'BEGIN', 'COMMIT', 'ROLLBACK', 'TRANSACTION', 'SAVEPOINT',
  'DECLARE', 'CURSOR', 'FETCH', 'CLOSE',
  'FUNCTION', 'PROCEDURE', 'TRIGGER', 'RETURNS', 'LANGUAGE',
  'PLPGSQL', 'SQL', 'IMMUTABLE', 'STABLE', 'VOLATILE',
  'AGGREGATE', 'WINDOW', 'OVER', 'PARTITION', 'ROWS', 'RANGE',
  'PRECEDING', 'FOLLOWING', 'UNBOUNDED', 'CURRENT'
];

const POSTGRESQL_FUNCTIONS = [
  // Aggregate functions
  'COUNT', 'SUM', 'AVG', 'MAX', 'MIN', 'ARRAY_AGG', 'STRING_AGG',
  'JSON_AGG', 'JSONB_AGG', 'JSON_OBJECT_AGG', 'JSONB_OBJECT_AGG',
  
  // String functions
  'CONCAT', 'SUBSTRING', 'LENGTH', 'UPPER', 'LOWER', 'TRIM', 'LTRIM', 'RTRIM',
  'REPLACE', 'SPLIT_PART', 'REGEXP_REPLACE', 'REGEXP_SPLIT_TO_TABLE',
  'LEFT', 'RIGHT', 'REVERSE', 'INITCAP', 'TRANSLATE',
  
  // Date/Time functions
  'NOW', 'CURRENT_DATE', 'CURRENT_TIME', 'CURRENT_TIMESTAMP',
  'DATE_PART', 'EXTRACT', 'AGE', 'INTERVAL',
  'DATE_TRUNC', 'TO_DATE', 'TO_TIMESTAMP', 'TO_CHAR',
  
  // Math functions
  'ABS', 'CEIL', 'FLOOR', 'ROUND', 'TRUNC', 'MOD', 'POWER', 'SQRT',
  'EXP', 'LN', 'LOG', 'SIN', 'COS', 'TAN', 'ASIN', 'ACOS', 'ATAN',
  'RANDOM', 'GENERATE_SERIES',
  
  // Array functions
  'ARRAY_LENGTH', 'ARRAY_POSITION', 'ARRAY_POSITIONS', 'ARRAY_APPEND',
  'ARRAY_PREPEND', 'ARRAY_CAT', 'ARRAY_REMOVE', 'UNNEST',
  
  // JSON functions
  'JSON_EXTRACT_PATH', 'JSON_EXTRACT_PATH_TEXT', 'JSON_TYPEOF',
  'JSON_BUILD_ARRAY', 'JSON_BUILD_OBJECT', 'JSON_ARRAY_LENGTH',
  'JSONB_EXTRACT_PATH', 'JSONB_EXTRACT_PATH_TEXT', 'JSONB_TYPEOF',
  'JSONB_BUILD_ARRAY', 'JSONB_BUILD_OBJECT', 'JSONB_ARRAY_LENGTH',
  
  // Window functions
  'ROW_NUMBER', 'RANK', 'DENSE_RANK', 'PERCENT_RANK', 'CUME_DIST',
  'NTILE', 'LAG', 'LEAD', 'FIRST_VALUE', 'LAST_VALUE', 'NTH_VALUE',
  
  // Conditional functions
  'COALESCE', 'NULLIF', 'GREATEST', 'LEAST',
  
  // Type conversion
  'CAST', 'CONVERT', 'TO_NUMBER', 'TO_CHAR'
];

const POSTGRESQL_TYPES = [
  'INTEGER', 'INT', 'SMALLINT', 'BIGINT', 'SERIAL', 'BIGSERIAL',
  'DECIMAL', 'NUMERIC', 'REAL', 'DOUBLE', 'PRECISION', 'MONEY',
  'CHARACTER', 'CHAR', 'VARCHAR', 'TEXT',
  'BOOLEAN', 'BOOL',
  'DATE', 'TIME', 'TIMESTAMP', 'TIMESTAMPTZ', 'INTERVAL',
  'UUID', 'JSON', 'JSONB', 'XML',
  'BYTEA', 'BIT', 'VARBIT',
  'INET', 'CIDR', 'MACADDR', 'MACADDR8',
  'POINT', 'LINE', 'LSEG', 'BOX', 'PATH', 'POLYGON', 'CIRCLE',
  'ARRAY', 'ENUM', 'COMPOSITE', 'RANGE',
  'HSTORE', 'LTREE', 'TSQUERY', 'TSVECTOR'
];

// Language configuration
const SQL_LANGUAGE_CONFIG: monaco.languages.LanguageConfiguration = {
  comments: {
    lineComment: '--',
    blockComment: ['/*', '*/']
  },
  brackets: [
    ['{', '}'],
    ['[', ']'],
    ['(', ')']
  ],
  autoClosingPairs: [
    { open: '{', close: '}' },
    { open: '[', close: ']' },
    { open: '(', close: ')' },
    { open: '"', close: '"' },
    { open: "'", close: "'" }
  ],
  surroundingPairs: [
    { open: '{', close: '}' },
    { open: '[', close: ']' },
    { open: '(', close: ')' },
    { open: '"', close: '"' },
    { open: "'", close: "'" }
  ],
  folding: {
    markers: {
      start: new RegExp('^\\s*--\\s*#?region\\b'),
      end: new RegExp('^\\s*--\\s*#?endregion\\b')
    }
  }
};

// Token provider for syntax highlighting
const SQL_TOKEN_PROVIDER: monaco.languages.IMonarchLanguage = {
  defaultToken: '',
  tokenPostfix: '.sql',
  ignoreCase: true,

  brackets: [
    { open: '[', close: ']', token: 'delimiter.square' },
    { open: '(', close: ')', token: 'delimiter.parenthesis' },
    { open: '{', close: '}', token: 'delimiter.curly' }
  ],

  keywords: POSTGRESQL_KEYWORDS,
  functions: POSTGRESQL_FUNCTIONS,
  types: POSTGRESQL_TYPES,

  operators: [
    '=', '>', '<', '!', '~', '?', ':', '==', '<=', '>=', '!=',
    '&&', '||', '++', '--', '+', '-', '*', '/', '&', '|', '^', '%',
    '<<', '>>', '>>>', '+=', '-=', '*=', '/=', '&=', '|=', '^=',
    '%=', '<<=', '>>=', '>>>='
  ],

  symbols: /[=><!~?:&|+\-*/^%]+/,

  tokenizer: {
    root: [
      { include: '@comments' },
      { include: '@whitespace' },
      { include: '@strings' },
      { include: '@numbers' },
      { include: '@identifiers' },
      { include: '@operators' }
    ],

    comments: [
      [/--+.*/, 'comment'],
      [/\/\*/, { token: 'comment.quote', bracket: '@open', next: '@comment' }]
    ],

    comment: [
      [/[^/*]+/, 'comment'],
      [/\*\//, { token: 'comment.quote', bracket: '@close', next: '@pop' }],
      [/./, 'comment']
    ],

    whitespace: [[/\s+/, 'white']],

    strings: [
      [/'/, { token: 'string.quote', bracket: '@open', next: '@string' }],
      [/"/, { token: 'string.double.quote', bracket: '@open', next: '@stringDouble' }]
    ],

    string: [
      [/[^']+/, 'string'],
      [/''/, 'string.escape'],
      [/'/, { token: 'string.quote', bracket: '@close', next: '@pop' }]
    ],

    stringDouble: [
      [/[^"]+/, 'string.double'],
      [/""/, 'string.double.escape'],
      [/"/, { token: 'string.double.quote', bracket: '@close', next: '@pop' }]
    ],

    numbers: [
      [/0[xX][0-9a-fA-F]*/, 'number.hex'],
      [/[$][+-]*\d*(\.\d*)?/, 'number.float'],
      [/((\d+(\.\d*)?)|(\.\d+))([eE][+-]?\d+)?/, 'number.float']
    ],

    identifiers: [
      [
        /[a-zA-Z_]\w*/,
        {
          cases: {
            '@keywords': 'keyword',
            '@functions': 'keyword.function',
            '@types': 'keyword.type',
            '@default': 'identifier'
          }
        }
      ]
    ],

    operators: [
      [/@symbols/, { cases: { '@operators': 'operator', '@default': '' } }],
      [/[;,.]/, 'delimiter']
    ]
  }
};

// Completion item provider
const createSqlCompletionProvider = (): monaco.languages.CompletionItemProvider => ({
  provideCompletionItems: (model, position) => {
    const word = model.getWordUntilPosition(position);
    const range = {
      startLineNumber: position.lineNumber,
      endLineNumber: position.lineNumber,
      startColumn: word.startColumn,
      endColumn: word.endColumn
    };

    const suggestions: monaco.languages.CompletionItem[] = [
      // Keywords
      ...POSTGRESQL_KEYWORDS.map(keyword => ({
        label: keyword,
        kind: monaco.languages.CompletionItemKind.Keyword,
        insertText: keyword,
        range
      })),
      
      // Functions
      ...POSTGRESQL_FUNCTIONS.map(func => ({
        label: func,
        kind: monaco.languages.CompletionItemKind.Function,
        insertText: `${func}()`,
        insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
        range
      })),
      
      // Types
      ...POSTGRESQL_TYPES.map(type => ({
        label: type,
        kind: monaco.languages.CompletionItemKind.TypeParameter,
        insertText: type,
        range
      }))
    ];

    return { suggestions };
  }
});

// Configure Monaco Editor for SQL
export const configureMonacoSqlLanguage = async (): Promise<void> => {
  // Register SQL language if not already registered
  const languages = monaco.languages.getLanguages();
  if (!languages.some(lang => lang.id === 'sql')) {
    monaco.languages.register({ id: 'sql' });
  }

  // Register language configuration
  monaco.languages.setLanguageConfiguration('sql', SQL_LANGUAGE_CONFIG);

  // Register token provider
  monaco.languages.setMonarchTokensProvider('sql', SQL_TOKEN_PROVIDER);

  // Register completion provider
  monaco.languages.registerCompletionItemProvider('sql', createSqlCompletionProvider());

  // Register formatting provider integrated with rawsql-ts service
  monaco.languages.registerDocumentFormattingEditProvider('sql', {
    provideDocumentFormattingEdits: async (model) => {
      try {
        // Import formatting services dynamically
        const { 
          createFormatSqlCommand 
        } = await import('@core/commands/format-sql-command');
        const { 
          createSqlFormattingService
        } = await import('@core/services/sql-formatting-service');
        
        const formattingService = createSqlFormattingService();
        
        const sql = model.getValue();
        if (!sql || sql.trim().length === 0) {
          return [];
        }
        
        // Use generic formatting for Monaco Editor
        const formatCommand = createFormatSqlCommand(formattingService);
        const result = formatCommand.execute({
          sql,
          databaseType: 'postgres'
        });
        
        if (result.success && result.formattedSql !== sql) {
          // Return edit that replaces the entire document
          const fullRange = model.getFullModelRange();
          return [{
            range: fullRange,
            text: result.formattedSql
          }];
        }
        
        return [];
      } catch (error) {
        console.error('[MONACO_SQL_FORMATTING] Error formatting SQL:', error);
        return [];
      }
    }
  });
};