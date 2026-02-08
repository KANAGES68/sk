function previewImage(input, imgId) {
    const file = input.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function (e) {
            const imgElement = document.getElementById(imgId);
            imgElement.src = e.target.result;
            imgElement.style.display = 'block';

            // Hide placeholder text
            const slot = imgElement.parentElement;
            const placeholder = slot.querySelector('.placeholder-text');
            if (placeholder) {
                placeholder.style.display = 'none';
            }
        }
        reader.readAsDataURL(file);
    }
}

// Auto-resize textareas
document.addEventListener('DOMContentLoaded', function () {
    const textareas = document.querySelectorAll('textarea.auto-resize');

    textareas.forEach(textarea => {
        textarea.addEventListener('input', function () {
            this.style.height = 'auto';
            this.style.height = (this.scrollHeight) + 'px';
        });
    });
});
