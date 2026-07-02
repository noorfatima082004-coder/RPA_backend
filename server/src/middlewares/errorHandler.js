// server/src/middlewares/errorHandler.js
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
    console.error('Request Error:', err);
    const status = err.status || 500;
    res.status(status).json({
        success: false,
        message: err.message || 'Internal Server Error',
    });
}

module.exports = { errorHandler };
