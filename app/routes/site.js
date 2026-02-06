module.exports = (Route) => {
    return [
        Route.GET('/backoffice', {
            'as': 'form.login',
            'uses': 'auth@form'
        }),
        Route.POST('/backoffice/login', {
            'as': 'form.login.submit',
            'uses': 'auth@login',
            'validation': 'loginRequest'
        }),
        Route.GET('/backoffice/logout', {
            'as': 'form.logout',
            'uses': 'auth@logout'
        }),
        Route.GET('/dashboard', {
            'as': 'home.index',
            'uses': 'dashboard@home',
            'middleware': ['loginAuthentication']
        })
    ]
}
