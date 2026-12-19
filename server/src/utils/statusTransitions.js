const transitions = {
  open: ["investigating"],
  investigating: ["resolved"],
  resolved: ["investigating"],
};

function canTransition(from, to) {
  return (transitions[from] || []).includes(to);
}

function allowedNextStatuses(status) {
  return transitions[status] || [];
}

module.exports = { canTransition, allowedNextStatuses };
