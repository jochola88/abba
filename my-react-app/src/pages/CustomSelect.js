import React from 'react';
import Select from 'react-select';

const options = [
  { value: 'chocolate', label: 'Chocolate' },
  { value: 'strawberry', label: 'Strawberry' },
  { value: 'vanilla', label: 'Vanilla' }
];

const customStyles = {
  control: (provided, state) => ({
    ...provided,
    backgroundColor: '#f5f5f5',
    borderColor: state.isFocused ? '#007bff' : '#ccc',
    boxShadow: state.isFocused ? '0 0 0 1px #007bff' : 'none',
    '&:hover': {
      borderColor: '#007bff'
    },
    minHeight: '40px',
    height: '40px'
  }),
  valueContainer: (provided) => ({
    ...provided,
    height: '40px',
    padding: '0 8px'
  }),
  input: (provided) => ({
    ...provided,
    margin: '0px'
  }),
  indicatorsContainer: (provided) => ({
    ...provided,
    height: '40px'
  }),
  option: (provided, state) => ({
    ...provided,
    backgroundColor: state.isFocused ? '#e6f0ff' : 'white',
    color: state.isFocused ? '#007bff' : '#333',
    '&:active': {
      backgroundColor: '#cce0ff'
    }
  }),
  menu: (provided) => ({
    ...provided,
    zIndex: 9999,
    top:40,
    marginTop:0
  }),
  indicatorSeparator:(provided)=>({
    ...provided,
    display:'none'
  })
};

export default function CustomSelect() {
  return (
    <div style={{ width: '300px' }}>
      <Select placeholder="Select Fruit" options={options} styles={customStyles} />
    </div>
  );
}