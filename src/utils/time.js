function now() {
  return new Date();
}

function minutesAgo(n) {
  return new Date(Date.now() - n * 60000);
}

function isOlderThan(date, minutes) {
  return (Date.now() - new Date(date).getTime()) > minutes * 60000;
}

function formatForLog(date) {
  return new Date(date).toISOString();
}

module.exports = {
  now,
  minutesAgo,
  isOlderThan,
  formatForLog,
};
