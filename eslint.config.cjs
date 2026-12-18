const { defineConfig } = require("eslint/config");
const js = require("@eslint/js");
const globals = require("globals");

module.exports = defineConfig([
    {
        // Excluded files and directories
        ignores: [
            "**/node_modules/**",
            "**/dist/**",
            "**/build/**",
            "**/coverage/**",
            "**/*.min.js"
        ]
    },
    {
        name: "project-config",

        files: ["**/*.js", "**/*.cjs"],

        // Enable ESLint's recommended rules
        extends: [js.configs.recommended],

        languageOptions: {
            ecmaVersion: "latest",
            sourceType: "commonjs",

            globals: {
                ...globals.node
            }
        },

        linterOptions: {
            noInlineConfig: false,
            reportUnusedDisableDirectives: "warn"
        },

        plugins: {},

        settings: {},

        rules: {
            // ==========================================
            // VARIABLES
            // ==========================================

            "no-undef": "off",                  // Undeclared variables
            "no-unused-vars": "warn",             // Unused variables
            "no-var": "error",                    // Usage of var
            "prefer-const": "warn",               // let that could be const
            "no-shadow": "warn",                  // Shadowing outer variables
            "no-redeclare": "error",              // Redeclaring variables
            "no-use-before-define": "warn",       // Usage before declaration
            "no-const-assign": "error",           // Reassigning constants
            "no-useless-assignment": "warn",      // Unnecessary assignments
            "no-implicit-globals": "warn",        // Implicit global variables
            "no-undefined": "off",                // Usage of undefined
            "no-global-assign": "error",          // Reassigning native globals


            // ==========================================
            // COMPARISONS AND CONDITIONS
            // ==========================================

            "eqeqeq": "error",                    // Require === and !==
            "no-cond-assign": "error",            // Assignment in conditions
            "no-constant-condition": "error",     // Constant conditions
            "no-constant-binary-expression": "error",
            "no-self-compare": "error",           // Comparing same variable
            "no-self-assign": "error",            // Assigning variable to itself
            "no-negated-condition": "off",        // Negated conditions
            "no-unneeded-ternary": "warn",        // Unnecessary ternaries
            "no-nested-ternary": "warn",          // Nested ternaries
            "no-ternary": "off",                  // All ternary operators
            "use-isnan": "error",                 // Incorrect NaN comparisons
            "valid-typeof": "error",              // Invalid typeof comparisons
            "no-dupe-else-if": "error",           // Duplicate else-if conditions


            // ==========================================
            // CONTROL FLOW
            // ==========================================

            "curly": "error",                     // Require curly braces
            "no-unreachable": "error",            // Unreachable code
            "no-unreachable-loop": "error",       // Unreachable loop iterations
            "no-fallthrough": "error",            // Switch fallthrough
            "no-duplicate-case": "error",         // Duplicate switch cases
            "default-case": "warn",               // Require switch default
            "default-case-last": "warn",          // Default must be last
            "no-else-return": "warn",             // Unnecessary else after return
            "no-empty": "warn",                   // Empty blocks
            "no-extra-label": "warn",             // Unnecessary labels
            "no-labels": "error",                 // Usage of labels
            "no-continue": "off",                 // Usage of continue
            "no-plusplus": "off",                 // Usage of ++ and --


            // ==========================================
            // FUNCTIONS
            // ==========================================

            "no-empty-function": "warn",          // Empty functions
            "no-unused-expressions": "error",     // Unused expressions
            "no-useless-return": "warn",          // Unnecessary returns
            "no-dupe-args": "error",               // Duplicate arguments
            "no-param-reassign": "warn",          // Reassigning parameters
            "no-invalid-this": "off",             // Invalid this contexts
            "consistent-return": "warn",          // Consistent return values
            "array-callback-return": "error",     // Return in array callbacks
            "default-param-last": "warn",         // Default parameters last
            "prefer-rest-params": "warn",         // Rest over arguments
            "prefer-spread": "warn",              // Spread over apply
            "prefer-arrow-callback": "off",       // Prefer arrow callbacks
            "func-names": "off",                  // Require named functions
            "func-style": "off",                  // Declaration vs expression
            "arrow-body-style": "off",            // Arrow function body style


            // ==========================================
            // ASYNC / PROMISES
            // ==========================================

            "no-async-promise-executor": "error", // Async Promise executors
            "no-promise-executor-return": "error",// Returning from executors
            "no-await-in-loop": "off",            // Await inside loops
            "require-await": "warn",              // Async without await
            "require-atomic-updates": "warn",     // Potential race conditions
            "prefer-promise-reject-errors": "error", // Reject with Error
            "no-return-await": "off",             // Deprecated rule; leave off


            // ==========================================
            // OBJECTS AND ARRAYS
            // ==========================================

            "no-dupe-keys": "error",              // Duplicate object keys
            "no-sparse-arrays": "error",          // Empty array slots
            "object-shorthand": "warn",          // Shorthand object properties
            "prefer-destructuring": "off",        // Prefer destructuring
            "no-array-constructor": "warn",       // Prefer array literals
            "no-object-constructor": "warn",      // Prefer object literals
            "no-prototype-builtins": "error",     // Unsafe prototype methods
            "no-unsafe-optional-chaining": "error",
            "dot-notation": "warn",               // Prefer obj.key
            "sort-keys": "off",                   // Sort object keys
            "grouped-accessor-pairs": "warn",     // Group getters and setters


            // ==========================================
            // CLASSES
            // ==========================================

            "constructor-super": "error",        // Correct super() calls
            "no-this-before-super": "error",      // this before super()
            "no-dupe-class-members": "error",     // Duplicate class members
            "no-useless-constructor": "warn",     // Unnecessary constructors
            "no-unused-private-class-members": "warn",
            "class-methods-use-this": "off",      // Methods not using this
            "no-new-native-nonconstructor": "error",


            // ==========================================
            // STRINGS AND REGULAR EXPRESSIONS
            // ==========================================

            "prefer-template": "warn",            // Prefer template literals
            "no-useless-concat": "warn",          // Unnecessary concatenation
            "no-useless-escape": "warn",          // Unnecessary escape chars
            "no-invalid-regexp": "error",         // Invalid regular expressions
            "no-empty-character-class": "error",  // Empty regex classes
            "no-control-regex": "warn",           // Control chars in regex
            "no-regex-spaces": "warn",            // Multiple regex spaces
            "prefer-regex-literals": "warn",      // Prefer regex literals


            // ==========================================
            // NAMING CONVENTIONS
            // ==========================================

            "camelcase": "off",                   // Require camelCase
            "new-cap": "warn",                    // Capitalized constructors
            "id-length": "off",                   // Identifier length
            "id-match": "off",                    // Identifier regex pattern
            "no-underscore-dangle": "off",        // Leading/trailing underscore
            "capitalized-comments": "off",        // Capitalized comments


            // ==========================================
            // CODE COMPLEXITY
            // ==========================================

            "complexity": ["warn", 15],           // Cyclomatic complexity
            "max-depth": ["warn", 4],             // Maximum nesting
            "max-params": ["warn", 5],            // Parameters per function
            "max-statements": ["off", 30],        // Statements per function
            "max-nested-callbacks": ["warn", 3],  // Nested callbacks
            "max-lines": ["off", {
                max: 500,
                skipBlankLines: true,
                skipComments: true
            }],
            "max-lines-per-function": ["warn", {
                max: 100,
                skipBlankLines: true,
                skipComments: true
            }],


            // ==========================================
            // CODE QUALITY
            // ==========================================

            "no-magic-numbers": "off",            // Hardcoded numeric values
            "no-lonely-if": "warn",               // Unnecessary nested if
            "no-useless-call": "warn",            // Unnecessary call/apply
            "no-useless-catch": "warn",           // Catch that only rethrows
            "no-extra-bind": "warn",              // Unnecessary bind()
            "no-new": "warn",                     // Unused object construction
            "no-sequences": "warn",               // Comma operators
            "no-bitwise": "off",                  // Bitwise operators
            "no-duplicate-imports": "off",        // ES module imports only
            "yoda": "warn",                       // Yoda conditions
            "radix": "warn",                      // Require parseInt radix
            "sort-vars": "off",                   // Sort variable declarations


            // ==========================================
            // SECURITY-RELATED PRACTICES
            // ==========================================

            "no-eval": "error",                   // Usage of eval()
            "no-implied-eval": "error",           // Implicit eval()
            "no-new-func": "error",               // Dynamic Function constructor
            "no-script-url": "error",             // javascript: URLs
            "no-extend-native": "error",          // Modify native prototypes
            "no-caller": "error",                 // arguments.caller/callee
            "no-with": "error",                   // Usage of with
            "no-restricted-globals": "off",       // Restrict specific globals
            "no-restricted-properties": "off",    // Restrict specific properties
            "no-restricted-syntax": "off",        // Restrict specific syntax


            // ==========================================
            // LOGGING AND DEBUGGING
            // ==========================================

            "no-console": "off",                  // Console statements
            "no-debugger": "error",               // Debugger statements
            "no-alert": "off"                     // Browser alert/prompt/confirm
        }
    }
]);