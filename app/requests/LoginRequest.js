const Joi = require('joi')
const SiteRequest = require('./siterequest')

class LoginRequest extends SiteRequest {
    rules() {
        return {
            "username": Joi.string().required(),
            "password": Joi.string().min(1).required()
        }
    }
}

module.exports = LoginRequest