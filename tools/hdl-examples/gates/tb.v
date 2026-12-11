// Testbench: applies all four input combinations
`timescale 1ns/1ps
module gates_tb;       // a testbench has no ports
  reg  a, b;
  wire y_and, y_or;

  // the design under test (DUT)
  gates dut (.a(a), .b(b), .y_and(y_and), .y_or(y_or));

  initial begin
    a = 0; b = 0; #10;
    a = 0; b = 1; #10;
    a = 1; b = 0; #10;
    a = 1; b = 1; #10;
    $display("All four input combinations applied.");
    $finish;
  end
endmodule
