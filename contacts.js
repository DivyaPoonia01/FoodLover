document.addEventListener('DOMContentLoaded', function () {
document.getElementById('contactForm').addEventListener('submit', function(event) {
    event.preventDefault(); // Prevent the form from submitting the default way

    const name = document.getElementById('name').value;
    const email = document.getElementById('email').value;
    const address = document.getElementById('address').value;
    const message = document.getElementById('message').value;

    const contactData = {
        name,
        email,
        address,
        message
    };

    // Send the data to the server using Fetch API
    fetch('http://localhost:3000/contact', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(contactData)
    })
    // .then(response => response.json())
    .then(response => {
        // Check if the response is OK (status code 200-299)
        if (!response.ok) {
            return response.text().then(text => {
                throw new Error(`Server responded with: ${text}`);
            });
        }
        // Parse the response as JSON
        return response.json();
    })

    .then(data => {
        alert(data.message); // Show the success message
        document.getElementById('contactForm').reset(); // Reset the form
    })
    .catch(error => {
        console.error('Error:', error);
        alert('There was an error submitting the form. Please try again.');
    });
});
});
