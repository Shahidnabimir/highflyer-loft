import React from 'react';

export default class ErrorCatcher extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 16, background: '#fee2e2', color: '#991b1b', borderRadius: 8, fontWeight: 'bold' }}>
          Crash Error: {this.state.error.message}
        </div>
      );
    }
    return this.props.children;
  }
}
