const reservationForm = document.getElementById('reservationForm');

reservationForm.addEventListener('submit', (e) => {
    e.preventDefault(); // Prevent form default submission behavior (page reload)


     // Log form elements to debug
     console.log(reservationForm.querySelector('#name'));
     console.log(reservationForm.querySelector('#email'));
     console.log(reservationForm.querySelector('#phone'));
     console.log(reservationForm.querySelector('#guests'));
     console.log(reservationForm.querySelector('#date'));
     console.log(reservationForm.querySelector('#message'));
 

    // Gather form data
    const reservationData = {
        name: reservationForm.querySelector('#name').value,
        email: reservationForm.querySelector('#email').value,
        phone: reservationForm.querySelector('#phone').value, // Make sure this is the correct input for phone
        numberOfGuests: reservationForm.querySelector('#guests').value,
        reservationDate: reservationForm.querySelector('#date').value,
         reservationTime: document.querySelector('#time').value,
        tableId: parseInt(document.querySelector('#table').value),
        message: reservationForm.querySelector('#message').value
    };

    // Send the reservation data to the server using fetch API
    fetch('http://localhost:3000/reservation', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(reservationData) // Send the data as JSON
    })
    .then(response => response.json()) // Parse the JSON response from the server
    
    .then(data => {
        alert(data.message); // Show server response message
        reservationForm.reset(); // Reset form after submission
    })
    .catch(error => {
        console.error('Error:', error);
        alert('There was an error making the reservation. Please try again.');
    });
});
