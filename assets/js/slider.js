const passwordInput = document.getElementById('form-004-pass');
const toggleButton = document.querySelector('.boton__revelarPassword');

toggleButton.addEventListener('click', () => {
    // Verificamos el estado actual
    const isPassword = passwordInput.getAttribute('type') === 'password';
    
    // Cambiamos el tipo de input
    passwordInput.setAttribute('type', isPassword ? 'text' : 'password');
    
    // Actualizamos los atributos de accesibilidad para lectores de pantalla
    toggleButton.setAttribute('aria-pressed', isPassword ? 'true' : 'false');
    toggleButton.setAttribute('aria-label', isPassword ? 'Ocultar contraseña' : 'Mostrar contraseña');
    
    // Opcional: Aquí puedes cambiar el código del SVG si quieres que el ojo aparezca "tachado" cuando la contraseña esté visible
});