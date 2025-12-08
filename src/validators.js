const EMAIL_REGEX = /^[\w.!#$%&'*+/=?^`{|}~-]+@[\w-]+(\.[\w-]+)+$/i;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DATE_MMYY_REGEX = /^(0[1-9]|1[0-2])\/(\d{2})$/;
const PASSWORD_REGEX = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/;

function validateSchema(payload, schema) {
    const errors = [];

    Object.entries(schema).forEach(([field, rules]) => {
        const value = payload[field];

        if (rules.required && (value === undefined || value === null || value === '')) {
            errors.push({ field, message: 'Field is required' });
            return;
        }

        if (value === undefined || value === null) {
            return;
        }

        if (rules.type === 'string' && typeof value !== 'string') {
            errors.push({ field, message: 'Must be a string' });
            return;
        }

        if (rules.type === 'number') {
            if (typeof value !== 'number' || Number.isNaN(value)) {
                errors.push({ field, message: 'Must be a number' });
                return;
            }
            if (rules.min !== undefined && value < rules.min) {
                errors.push({ field, message: `Must be >= ${rules.min}` });
            }
            if (rules.max !== undefined && value > rules.max) {
                errors.push({ field, message: `Must be <= ${rules.max}` });
            }
            // appeler la validation personnalisée pour les nombres également
            if (typeof rules.validate === 'function') {
                const result = rules.validate(value, payload);
                if (result !== true) {
                    errors.push({ field, message: result || 'Invalid value' });
                }
            }
            return;
        }

        if (rules.type === 'boolean' && typeof value !== 'boolean') {
            errors.push({ field, message: 'Must be a boolean' });
            return;
        }

        if (rules.regex && !rules.regex.test(value)) {
            errors.push({ field, message: 'Invalid format' });
            return;
        }

        if (rules.minLength && value.length < rules.minLength) {
            errors.push({ field, message: `Must be at least ${rules.minLength} characters` });
        }

        if (rules.maxLength && value.length > rules.maxLength) {
            errors.push({ field, message: `Must be at most ${rules.maxLength} characters` });
        }

        if (typeof rules.validate === 'function') {
            const result = rules.validate(value, payload);
            if (result !== true) {
                errors.push({ field, message: result || 'Invalid value' });
            }
        }
    });

    return errors;
}

const schemas = {
  register: {
    username: { required: true, type: 'string', minLength: 3, maxLength: 50 },
    email: { required: true, type: 'string', regex: EMAIL_REGEX },
    password: { required: true, type: 'string', regex: PASSWORD_REGEX },
  },
  login: {
    email: { required: true, type: 'string', regex: EMAIL_REGEX },
    password: { required: true, type: 'string', minLength: 8 },
  },
  card: {
    numberCard: { required: true, type: 'string', minLength: 8, maxLength: 19 },
    firstNumbers: { required: true, type: 'number', min: 0 },
    lastNumbers: {
      required: true,
      type: 'number',
      min: 0,
      validate: (value) => (value.toString().length === 4 ? true : 'Must be 4 digits'),
    },
    expirationDate: { required: true, type: 'string', regex: DATE_MMYY_REGEX },
  },
  cardUpdate: {
    numberCard: { required: false, type: 'string', minLength: 8, maxLength: 19 },
    firstNumbers: { required: false, type: 'number', min: 0 },
    lastNumbers: {
      required: false,
      type: 'number',
      min: 0,
      validate: (value) => (value.toString().length === 4 ? true : 'Must be 4 digits'),
    },
    expirationDate: { required: false, type: 'string', regex: DATE_MMYY_REGEX },
    userId: { required: false, type: 'string', regex: UUID_REGEX },
  },
  transaction: {
    amount: { required: true, type: 'number', min: 0.01 },
    isRefunded: { required: false, type: 'boolean' },
    refundAmount: {
        required: false,
        type: 'number',
        min: 0,
        validate: (value, payload) =>
            payload.amount === undefined || value <= payload.amount
                ? true
                : 'Must be <= amount',
    },
    message: { required: false, type: 'string', maxLength: 5000 },
    cardId: { required: true, type: 'string', regex: UUID_REGEX },
  },
  transactionUpdate: {
    amount: { required: false, type: 'number', min: 0.01 },
    isRefunded: { required: false, type: 'boolean' },
    refundAmount: {
        required: false,
        type: 'number',
        min: 0,
        validate: (value, payload) =>
            payload.amount === undefined || value <= payload.amount
                ? true
                : 'Must be <= amount',
    },
    message: { required: false, type: 'string', maxLength: 5000 },
    cardId: { required: false, type: 'string', regex: UUID_REGEX },
  },
  userUpdate: {
    username: { required: false, type: 'string', minLength: 3, maxLength: 50 },
    email: { required: false, type: 'string', regex: EMAIL_REGEX },
    role: {
      required: false,
      type: 'string',
      validate: (value) =>
        ['user', 'admin'].includes(value) ? true : 'Role must be "user" or "admin"',
    },
  },
};

module.exports = {
  validateSchema,
  schemas,
};
